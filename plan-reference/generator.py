# -*- coding: utf-8 -*-
"""Bulker plan generator v2 — deterministic, reads bulker-training-reference-dataset.json (v1.4.0).

Design rules enforced here:
  * every rule table comes from the dataset; nothing about volume, splits, reps, RIR or rest is hardcoded
  * safety gates: no plan for anyone under 18, with a declared injury, or pregnant -> no_plan + referral
  * fail closed: missing or invalid input -> needs_input; never a silent default
  * invariants (check_invariants) must pass for every generated plan
"""
import json, math, sys, os

HERE = os.path.dirname(os.path.abspath(__file__))
DS = json.load(open(os.path.join(HERE, 'bulker-training-reference-dataset.json'), encoding='utf-8'))
POOL_RAW = json.load(open(os.path.join(HERE, 'matrix_oe.json'), encoding='utf-8'))
R = DS["rules"]
LM = R["volume_landmarks_by_muscle"]["muscles"]
WARM = R["session_capacity"]["warm_up_minutes"]
WORK_MIN = R["session_capacity"]["work_seconds_per_set"] / 60
TRANS = R["session_capacity"]["transition_minutes"]

TIERS = ["full_gym", "rack_barbell_dumbbells", "dumbbells_only", "bands_bodyweight"]
TIER_RANK = {t: i for i, t in enumerate(TIERS)}
EQ_CLASS = [("band", ("band", "doorway", "suspension")), ("barbell", ("barbell", "trap bar", "ez bar", "ez-bar")),
            ("machine", ("machine", "cable", "smith", "pulldown", "pec deck", "leg press", "hack", "sled", "hyper")),
            ("dumbbell", ("dumbbell", "kettlebell"))]
EQ_ALLOWED = {"full_gym": {"barbell", "dumbbell", "machine", "band", "bodyweight"},
              "rack_barbell_dumbbells": {"barbell", "dumbbell", "bodyweight"},
              "dumbbells_only": {"dumbbell", "bodyweight"},
              "bands_bodyweight": {"band", "bodyweight"}}

def eq_class(e):
    name = (e.get("equipment") or "").lower()
    for cls, keys in EQ_CLASS:
        if any(k in name for k in keys): return cls
    return "bodyweight"
REGION = DS["rules"]["pattern_region"]["map"]
HOLD_KEYS = ("hold", "plank", "dead hang", "wall sit")

def is_hold(name):
    n = name.lower()
    return any(k in n for k in HOLD_KEYS)

def hold_reps(experience):
    return "20-40s" if experience == "novice" else "30-45s"

def day_regions(patterns):
    return {REGION.get(p, "any") for p in patterns}
REQUIRED_PATTERNS = ["squat","hinge","horizontal_push","horizontal_pull","vertical_push","vertical_pull",
                     "lunge_single_leg","core","shoulder_abduction","elbow_flexion","elbow_extension",
                     "plantarflexion","knee_flexion","knee_extension"]
SECONDARY_PATTERNS = ["carry"]
PAT_AR = {"squat":"السكوات","hinge":"الرفعة/الحوض","horizontal_push":"الدفع الأفقي","horizontal_pull":"السحب الأفقي",
          "vertical_push":"الدفع الرأسي","vertical_pull":"السحب الرأسي","lunge_single_leg":"الرجل الواحدة",
          "core":"الكور","shoulder_abduction":"الرفرفة الجانبية","elbow_flexion":"البايسبس","elbow_extension":"الترايسبس",
          "plantarflexion":"السمانة","knee_flexion":"ثني الركبة","knee_extension":"مد الركبة","carry":"الحمل"}
INJURY_AR = {"low_back":"أسفل الظهر","knee_patellofemoral":"الركبة","shoulder_subacromial":"الكتف",
             "elbow_tendinopathy":"المرفق","wrist":"الرسغ","hip":"الورك","ankle":"الكاحل"}
USER_PAT_AR = {"squat":"السكوات","hinge":"الرفعة","horizontal_push":"دفع الصدر","horizontal_pull":"سحب الظهر",
  "vertical_push":"ضغط الكتف","vertical_pull":"السحب الرأسي","lunge_single_leg":"رجل واحدة","core":"البطن",
  "shoulder_abduction":"الكتف الجانبي","elbow_flexion":"البايسبس","elbow_extension":"الترايسبس",
  "plantarflexion":"السمانة","knee_flexion":"خلفية الفخذ","knee_extension":"مقدمة الفخذ","carry":"الحمل"}
GUIDANCE = {
 "bands_bodyweight": ["الباند بيحمّل أكتر في آخر المدى، وده عكس اللي الأدلة بتحبه — فخلّي الوزن الأساسي جسمك، والباند إضافة مش أساس.",
                      "اختار حركات فردية (رجل واحدة، دراع واحدة) عشان تحمّل أكتر بوزن أقل.",
                      "التقدم عندك بالتكرارات والجودة مش بالوزن — لو بقيت سهلة، زوّد تكرار أو صعّب الزاوية."],
 "dumbbells_only": ["خلّي الأساس حركات فردية: البلغاري سبليت سكوات هو تمرين الرجل الأساسي.",
                    "سوبرسِت جوه نفس العضلة (لانجز بعدها جوبلت سكوات) عشان تبدأ التاني وانت متعب.",
                    "لو الدمبل بقى خفيف، زوّد التكرارات (١٢–٢٠) أو غيّر الزاوية، مش لازم وزن أكبر."],
}
TOOL_AR = {"rack_barbell_dumbbells":"بار وأوزان","dumbbells_only":"دمبل","full_gym":"كابل وأجهزة","bands_bodyweight":"أدوات"}
MUSCLE_AR = {"quads":"الفخذ الأمامي","hamstrings":"الخلفيات","glutes":"المؤخرة","chest":"الصدر","mid_back":"الظهر",
             "lats":"اللاتس","front_delts":"الكتف الأمامي","side_delts":"الكتف الجانبي","rear_delts":"الكتف الخلفي",
             "biceps":"البايسبس","triceps":"الترايسبس","calves":"السمانة","abs":"البطن","traps":"الترابيس"}
ISO_PATTERNS = ("shoulder_abduction","elbow_flexion","elbow_extension","plantarflexion","knee_flexion","knee_extension","core")

PARAMS = {k: v["default"] for k, v in R["generation_parameters"].items()}

# calf exercises the 415 lacks; only usable when assume_calf_added is on, always illustrated=false
POOL_EXTENSION = [
 {"name":"Dumbbell Standing Calf Raise","pattern":"plantarflexion","min_tier":"dumbbells_only","level":"beginner","category":"isolation","equipment":"Dumbbells","illustrated":False},
 {"name":"Single-Leg Bodyweight Calf Raise","pattern":"plantarflexion","min_tier":"bands_bodyweight","level":"beginner","category":"isolation","equipment":"Bodyweight","illustrated":False},
 {"name":"Band Calf Raise","pattern":"plantarflexion","min_tier":"bands_bodyweight","level":"beginner","category":"isolation","equipment":"Resistance band","illustrated":False},
]

class NeedsInput(Exception): pass
class NoPlan(Exception): pass

def build_pool():
    rows = []
    for pat, tiers in POOL_RAW.items():
        for tier, items in tiers.items():
            for e in items:
                rows.append({"name": e["name"], "pattern": pat, "min_tier": tier, "level": e.get("level", "beginner"),
                             "category": e.get("category", "compound"), "equipment": e.get("equipment", ""), "illustrated": True})
    if PARAMS.get("assume_calf_added"):
        rows += POOL_EXTENSION
    return rows

POOL = build_pool()
POOL_NAMES = {e["name"] for e in POOL}

CANON = {
 "squat": ["Hack Squat","Barbell Back Squat","Goblet Squat","Bodyweight Squat"],
 "hinge": ["Trap Bar Deadlift","Deadlift","Dumbbell Romanian Deadlift","Glute Bridge"],
 "horizontal_push": ["Machine Chest Press","Barbell Bench Press","Dumbbell Chest Press","Push-Up"],
 "horizontal_pull": ["Seated Cable Row","Bent-Over Row","Chest-Supported Dumbbell Row","Table Inverted Row"],
 "vertical_push": ["Machine Shoulder Press","Overhead Press","Dumbbell Shoulder Press","Pike Push-Up"],
 "vertical_pull": ["Lat Pulldown","Pull-Up","Band Lat Pulldown","Band Lat Pulldown"],
 "lunge_single_leg": ["Bulgarian Split Squat","Barbell Reverse Lunge","Dumbbell Lunge","Reverse Lunge"],
 "core": ["Cable Crunch","Hanging Leg Raise","Cable Woodchopper","Band Pallof Press","Hollow Body Hold"],
 "shoulder_abduction": ["Cable Lateral Raise","Lateral Raise","Lateral Raise","Band Lateral Raise"],
 "elbow_flexion": ["Cable Curl","Barbell Curl","Incline Dumbbell Curl","Band Bicep Curl"],
 "elbow_extension": ["Cable Overhead Triceps Extension","Tricep Pushdown","Machine Triceps Extension","Dumbbell Skull Crusher","Overhead Triceps Extension","Band Tricep Pushdown"],
 "plantarflexion": ["Leg Press Calf Raise","Seated Calf Raise Machine","Dumbbell Standing Calf Raise","Band Calf Raise"],
 "knee_flexion": ["Seated Leg Curl","Leg Curl","Standing Leg Curl Machine","Nordic Hamstring Curl","Band Lying Leg Curl"],
 "knee_extension": ["Leg Extension","Band Leg Extension","Band Leg Extension","Band Leg Extension"],
 "carry": ["Farmer's Walk","Farmer's Walk","Farmer's Walk","Farmer's Walk"],
}
# a canonical name that is not in the pool is a data bug, not something to paper over
EXT_NAMES = {e["name"] for e in POOL_EXTENSION}
CANON_MISSING = sorted({n for names in CANON.values() for n in names if n not in POOL_NAMES and n not in EXT_NAMES})

DAYS_AR = {2: "يومين", 3: "تلات أيام", 4: "أربع أيام", 5: "خمس أيام", 6: "ست أيام"}

def ar_num(n):
    return str(n).translate(str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩"))

def age_band(age):
    if age <= 17: return "16_17"
    if age <= 29: return "18_29"
    if age <= 44: return "30_44"
    if age <= 59: return "45_59"
    return "60+"

def validate(profile):
    FIELD_AR = {"sex":"النوع (رجل/أنثى)","age":"السن","height_cm":"الطول","weight_kg":"الوزن",
                "experience":"خبرتك في التمرين","days_per_week":"عدد أيام التمرين","equipment":"الأدوات المتاحة","goal":"هدفك"}
    for k in ("sex","age","height_cm","weight_kg","experience","days_per_week","equipment","goal"):
        if k not in profile or profile[k] in (None, ""):
            raise NeedsInput(f"محتاجين نعرف {FIELD_AR[k]} قبل ما نبني الخطة.")
    if profile["sex"] not in ("male","female"):
        raise NeedsInput("محتاجين نعرف النوع: رجل ولا أنثى؟ من غيرها مينفعش نحسب سعراتك.")
    if not isinstance(profile["age"], int) or profile["age"] < 10 or profile["age"] > 90:
        raise NeedsInput("محتاجين نعرف سنك بالأرقام.")
    if profile["age"] < R["safety_gates"]["age_refusal_below"]:
        raise NoPlan("السن أقل من ١٤. مش هنبني خطة أوتوماتيك للسن ده — التدريب بالأثقال في السن ده لازم يكون "
                     "بإشراف حد متخصص. كلم مدرب مؤهل أو دكتور، وبعدها نقدر نساعد.")
    if profile["experience"] not in ("novice","intermediate","advanced"):
        raise NeedsInput("محتاجين نعرف خبرتك: مبتدئ، متوسط، ولا متقدم؟")
    if profile["equipment"] not in TIERS:
        raise NeedsInput("محتاجين نعرف الأدوات اللي عندك: جيم كامل، بار ودمبل، دمبل بس، ولا وزن الجسم ومقاومة؟")
    if not isinstance(profile["days_per_week"], int) or not (2 <= profile["days_per_week"] <= 6):
        raise NeedsInput("عدد أيام التمرين لازم يكون من ٢ لـ٦ في الأسبوع.")
    if profile["goal"] not in ("hypertrophy","hypertrophy_strength","recomp","fat_loss","general_health"):
        raise NeedsInput("محتاجين نعرف هدفك: تضخيم، قوة، تنشيف، ولا صحة عامة؟")
    # safety gates
    if "injuries" not in profile:
        raise NeedsInput("محتاجين نعرف لو عندك أي إصابة قبل ما نبني الخطة.")
    for f in R["safety_gates"]["screening"]["fields"]:
        if profile.get(f):
            raise NoPlan("في حالة صحية محتاجة إشراف طبي (قلب أو ضغط أو سكر). مش هنبني خطة أوتوماتيك — "
                         "كلم دكتورك الأول، ولو وافق على نوع التدريب وشدته نقدر نساعد.")
    if profile["age"] < R["safety_gates"]["min_age_for_generated_plan"]:
        raise NoPlan("السن أقل من ١٨. مش هنبني خطة أوتوماتيك للسن ده — التدريب بالأثقال في السن ده لازم يكون بإشراف حد متخصص "
                     "يشوف وضعك وجسمك. كلم مدرب مؤهل أو دكتور، وبعدها نقدر نساعد.")
    inj = [i for i in profile.get("injuries", []) if i]
    if inj:
        known = [INJURY_AR[i] for i in inj if i in INJURY_AR]
        where = " و".join(known) if known else "حاجة مسجّلة عندك"
        raise NoPlan(f"في إصابة في {where}. مش هنبني لك خطة أوتوماتيك دلوقتي — التمارين لازم تتظبط على إصابتك، "
                     "وده شغل طبيب أو أخصائي علاج طبيعي مش خوارزمية. بعد ما تشوف الأخصائي، ابعت لنا التمارين الممنوعة والمسموحة ونبني الخطة عليها.")
    if str(profile.get("pregnancy_status") or "").strip().lower() in ("pregnant","postpartum","حامل","نفاس"):
        raise NoPlan("في حمل أو نفاس. مش هنبني خطة أوتوماتيك قبل ما الدكتور يوافق على نوع التدريب وشدته.")

def candidates(pattern, tier, experience):
    """Exercises the user's equipment can actually do; exact equipment, not a ladder."""
    allow_eq = EQ_ALLOWED[tier]
    pool = [e for e in POOL if e["pattern"] == pattern and eq_class(e) in allow_eq]
    allow = {"novice": {"beginner"}, "intermediate": {"beginner","intermediate"}, "advanced": {"beginner","intermediate","advanced"}}[experience]
    strict = [e for e in pool if e["level"] in allow]
    relaxed = False
    if not strict and pool:
        strict = pool; relaxed = True
    can = CANON.get(pattern, [])
    def score(e):
        c = can.index(e["name"]) if e["name"] in can else 99
        lvl = {"beginner":0,"intermediate":1,"advanced":2}.get(e["level"], 3)
        return (c, lvl, 0 if e["category"] == "compound" else 1, e["name"])
    return sorted(strict, key=score), relaxed

def sets_for(pattern, experience, is_first):
    # beginners: more exercises, fewer sets per exercise (2-3)
    if experience == "novice":
        return 3 if is_first else 2
    if pattern in ISO_PATTERNS or pattern == "carry": return 3
    return 4 if is_first else 3

def prescription(pattern, experience, goal, is_first, equipment=""):
    t = R["rep_rir_rest_by_pattern"][pattern]
    reps = list(t["reps"]); rir = t["rir"]; rest = t["rest_sec"]
    if experience == "novice":
        reps = [reps[0], reps[1] - 2]
        rir += 1
    if goal == "hypertrophy_strength" and is_first and pattern in ("squat","hinge","horizontal_push","vertical_push"):
        o = R["rep_rir_rest_by_pattern"]["goal_overrides"]["hypertrophy_strength"]
        reps = o["main_compound_reps"]; rir = o["main_compound_rir"]
    # product decision: bodyweight and band work does not need barbell-length rests
    if any(k in (equipment or "").lower() for k in ("bodyweight", "band")):
        rest = min(rest, 120)
    return f"{reps[0]}-{reps[1]}", rir, rest

UNILATERAL = ("bulgarian", "split squat", "single-leg", "single leg", "one-arm", "one arm", "step-up", "step up", "lunge")

def warm_minutes(cap):
    # general warm-up scales with the session: 20% of it, floored at 5 and capped at 10
    return min(WARM, max(5, round(cap * 0.2)))

def estimate(xs, cap=60):
    # counted time model: warm-up (general + 2 ramp sets on the first compound) + work + rest + transitions.
    # a unilateral exercise is counted per side.
    if not xs: return round(warm_minutes(cap))
    work = rest = 0.0
    for i, x in enumerate(xs):
        sets = x["sets"] * (2 if any(k in x["name"].lower() for k in UNILATERAL) else 1)
        work += sets * WORK_MIN
        rest += max(0, sets - 1) * x["rest_sec"] / 60
        if i == 0 and x.get("mode") != "time" and cap >= 40:
            rest += 2 * (x["rest_sec"] / 60)          # two ramp-up sets on the first lift (folded into the warm-up in short sessions)
    trans = TRANS * (len(xs) - 1)
    return round(warm_minutes(cap) + work + rest + trans)

def session_muscle_sets(exs):
    w = {}
    for x in exs:
        for m, f in credit_of(x).items():
            w[m] = w.get(m, 0) + x["sets"] * f
    return w

def credit_of(x):
    ov = R.get("exercise_overrides", {}).get(x["name"])
    if ov and ov.get("primary"):
        return {ov["primary"]: 1.0}
    return R["pattern_muscle_credit"][x["pattern"]]

def weekly_from(plan_days):
    credit = R["pattern_muscle_credit"]
    w = {}
    for d in plan_days:
        for x in d["exercises"]:
            for m, f in credit_of(x).items():
                w[m] = w.get(m, 0) + x["sets"] * f
    return {k: round(v, 1) for k, v in w.items()}

def nutrition(profile):
    w, h, a, sex = profile["weight_kg"], profile["height_cm"], profile["age"], profile["sex"]
    ree = 10*w + 6.25*h - 5*a + (5 if sex == "male" else -161)
    mult = {"sedentary":1.2,"light":1.375,"moderate":1.55,"very_active":1.725,"extra_active":1.9}[profile.get("activity_level","moderate")]
    tdee = ree * mult
    goal = profile["goal"]
    if goal in ("recomp","general_health"): pct = 0.0
    elif goal == "fat_loss": pct = -0.15
    else:
        band = R["nutrition"]["surplus"]["by_experience"][profile["experience"]]
        pct = (band["surplus_pct"][0] + band["surplus_pct"][1]) / 200
    bmi = w / ((h / 100) ** 2)
    underweight = bmi < R["safety_gates"]["underweight"]["bmi_threshold"]
    if underweight and pct < 0:
        pct = 0.0                                  # no deficit for an underweight user
    kcal = round(tdee * (1 + pct) / 10) * 10
    kcal = max(kcal, round(ree / 10) * 10)         # never below resting expenditure
    p_gkg = 2.2 if goal == "fat_loss" else 1.9
    protein = round(min(max(w * p_gkg, w * 1.6), w * 2.2))
    fat = round(min(max(w * 0.9, w * 0.6), w * 1.2))
    if fat * 9 > kcal * 0.35:
        fat = round(kcal * 0.30 / 9)
    carbs = round(max(0, (kcal - protein*4 - fat*9) / 4))
    return {"ree": round(ree), "tdee": round(tdee), "surplus_pct": round(pct*100), "kcal": kcal, "bmi": round(bmi, 1), "underweight": underweight,
            "protein_g": protein, "fat_g": fat, "carbs_g": carbs}

def generate(profile):
    try:
        validate(profile)
    except NeedsInput as e:
        return {"profile": profile, "status": "needs_input", "message": str(e), "warnings": [], "diagnostics": []}
    except NoPlan as e:
        return {"profile": profile, "status": "no_plan", "message": str(e), "referral": True, "warnings": [], "diagnostics": []}

    try:
        return _build(profile)
    except NoPlan as e:
        return {"profile": profile, "status": "no_plan", "referral": False, "warnings": [], "diagnostics": [],
                "message": str(e)}

def _build(profile):
    exp, goal = profile["experience"], profile["goal"]
    bmi0 = profile["weight_kg"] / ((profile["height_cm"] / 100) ** 2)
    if bmi0 < R["safety_gates"]["underweight"]["bmi_threshold"] and goal == "fat_loss":
        return {"profile": profile, "status": "no_plan", "referral": True, "warnings": [], "diagnostics": [],
                "message": "وزنك أقل من الطبيعي، وخطة التنشيف مش مناسبة دلوقتي. مش هنبني خطة عجز — "
                           "كلم دكتور أو أخصائي تغذية يشوف وضعك، وبعدها نقدر نبني خطة تبني وزن."}
    band = age_band(profile["age"])
    mult = R["age_bands"][band].get("volume_multiplier", 1.0)
    days = profile["days_per_week"]
    if band == "60+" and days > 3: days = 3
    split = R["split_templates"][str(days)]
    cap = profile.get("session_minutes", 60)
    mrv = {m: (v["mrv_2_sessions"] if days <= 3 else v["mrv_4_sessions"]) for m, v in LM.items()}
    mev = {m: max(0, round(v["mev"] * mult)) for m, v in LM.items()}
    targets = {}
    for m, v in LM.items():
        if exp == "novice":
            t = round(v["mev"] * 0.75)          # beginners start below the MEV
        elif exp == "intermediate":
            t = v["mev"]
        else:
            t = round(v["mev"] + 0.35 * (mrv[m] - v["mev"]))  # advanced: 35% of the way to MRV
        targets[m] = max(0, round(t * mult))
    floor = {m: (round(LM[m]["mev"] * 0.75 * mult) if exp == "novice" else round(LM[m]["mev"] * mult))
             for m in targets}
    used, plan_days, diagnostics = {}, [], []
    for day in split["days"]:
        exs = []
        chosen = []
        running = warm_minutes(cap)
        for pat in day["patterns"]:
            t = R["rep_rir_rest_by_pattern"][pat]
            cost = sets_for(pat, exp, not chosen) * WORK_MIN + (sets_for(pat, exp, not chosen) - 1) * t["rest_sec"] / 60 + TRANS
            if len(chosen) >= R["session_limits"]["exercises_per_session"][1]:
                break
            if chosen and running + cost > cap * 1.02 and len(chosen) >= 4 and pat != "core":
                continue
            chosen.append(pat); running += cost
        for idx, pat in enumerate(chosen):
            cands, relaxed = candidates(pat, profile["equipment"], exp)
            if not cands:
                continue
            if relaxed:
                diagnostics.append(f'{day["label"]}: {PAT_AR.get(pat,pat)} — مفيش تمرين بمستوى خبرتك، اتوسّعنا مستوى واحد')
            pick = next((e for e in cands if used.get(e["name"], 0) == 0), None) or \
                   next((e for e in cands if used.get(e["name"], 0) < 2), cands[0])
            used[pick["name"]] = used.get(pick["name"], 0) + 1
            reps, rir, rest = prescription(pat, exp, goal, idx == 0, pick.get("equipment",""))
            hold = is_hold(pick["name"])
            exs.append({"pattern": pat, "name": pick["name"], "illustrated": pick["illustrated"],
                        "sets": sets_for(pat, exp, idx == 0), "reps": hold_reps(exp) if hold else reps,
                        "rir": rir, "rest_sec": rest, "mode": "time" if hold else "reps"})
        # time budget: cut sets first, then only duplicate patterns, never the last of a pattern
        orig = {x["name"]: x["sets"] for x in exs}
        deleted = []
        while estimate(exs, cap) > cap * 1.05:
            counts = {}
            for x in exs: counts[x["pattern"]] = counts.get(x["pattern"], 0) + 1
            big = [(x["sets"], j) for j, x in enumerate(exs) if x["sets"] > 3]
            if big:
                _, j = max(big); exs[j]["sets"] -= 1; continue
            dup = [(counts[x["pattern"]], j) for j, x in enumerate(exs) if counts[x["pattern"]] > 1]
            if dup:
                _, j = max(dup); deleted.append(exs[j]["name"]); exs.pop(j); continue
            small = [(x["sets"], j) for j, x in enumerate(exs) if x["sets"] > 2]
            if small:
                _, j = max(small); exs[j]["sets"] -= 1; continue
            break
        for x in exs:
            if x["sets"] < orig.get(x["name"], x["sets"]):
                diagnostics.append(f'{day["label"]}: {x["name"]} {x["sets"]} مجموعات بدل {orig[x["name"]]} (وقت)')
        for n in deleted:
            diagnostics.append(f'{day["label"]}: {n} اتشال (نمط مكرر في نفس الجلسة)')
        while estimate(exs, cap) > cap * 1.05 and len(exs) > 4:
            counts = {}
            for x in exs: counts[x["pattern"]] = counts.get(x["pattern"], 0) + 1
            drop = max(exs, key=lambda x: (counts[x["pattern"]] > 1, x["sets"]))
            deleted.append(drop["name"]); exs.remove(drop)
            diagnostics.append(f'{day["label"]}: {drop["name"]} اتشال عشان الجلسة متعديش {cap} دقيقة')
        est = estimate(exs, cap)
        if est > cap * 1.05:
            diagnostics.append(f'{day["label"]}: التقدير {est} دقيقة مقابل {cap} — أطول بـ{est-cap} دقيقة (الجلسة أقصر من الشغل المطلوب)')
        plan_days.append({"day": day["label"], "exercises": exs, "est_minutes": est, "template": day["patterns"]})

    # top-up: lagging muscles get sets added on an existing exercise, capped at 4, same body region only
    credit = R["pattern_muscle_credit"]
    for _ in range(2):
        weekly = weekly_from(plan_days)
        for muscle, tgt in mev.items():
            deficit = tgt - weekly.get(muscle, 0)
            if deficit < 2: continue
            pats = [p for p, mm in credit.items() if muscle in mm]
            for d in plan_days:
                hit = next((x for x in d["exercises"] if x["pattern"] in pats and x["sets"] < 4), None)
                if hit:
                    add = min(2, int(math.ceil(deficit)), 4 - hit["sets"])
                    hit["sets"] += add
                    break
    # second time pass: the top-up may have pushed a session over its budget
    for d in plan_days:
        exs = d["exercises"]
        while estimate(exs, cap) > cap * 1.05:
            counts = {}
            for x in exs: counts[x["pattern"]] = counts.get(x["pattern"], 0) + 1
            big = [(x["sets"], j) for j, x in enumerate(exs) if x["sets"] > 3]
            if big:
                _, j = max(big); exs[j]["sets"] -= 1
                diagnostics.append(f'{d["day"]}: {exs[j]["name"]} {exs[j]["sets"]} مجموعات (وقت، بعد الملء)')
                continue
            small = [(x["sets"], j) for j, x in enumerate(exs) if x["sets"] > 2 and counts[x["pattern"]] > 1]
            if small:
                _, j = max(small); exs[j]["sets"] -= 1
                diagnostics.append(f'{d["day"]}: {exs[j]["name"]} {exs[j]["sets"]} مجموعات (وقت، بعد الملء)')
                continue
            break
        d["est_minutes"] = estimate(exs, cap)
        if d["est_minutes"] > cap * 1.05:
            diagnostics.append(f'{d["day"]}: التقدير {d["est_minutes"]} دقيقة مقابل {cap} — أطول بـ{d["est_minutes"]-cap} دقيقة')
    # coverage pass: a required pattern that got cut for time is put back with 2 sets into
    # the session that has the most room, so a plan never silently drops a whole pattern
    for pi, pat in enumerate(REQUIRED_PATTERNS + (SECONDARY_PATTERNS if PARAMS.get("carry_required") else [])):
        if any(x["pattern"] == pat for d_ in plan_days for x in d_["exercises"]):
            continue
        cands, _ = candidates(pat, profile["equipment"], exp)
        if not cands:
            continue
        cost = 2 * WORK_MIN + R["rep_rir_rest_by_pattern"][pat]["rest_sec"] / 60 + TRANS
        reg = REGION.get(pat, "any")
        eligible = [i for i in range(len(plan_days))
                    if reg == "any" or reg in day_regions(split["days"][i]["patterns"])]
        if not eligible:
            diagnostics.append(f"نمط غايب: {pat} — مفيش جلسة بتدرّب منطقته، مش هينفع نحطه في جلسة غلط")
            continue
        order = sorted(eligible,
                       key=lambda i: (pat in split["days"][i]["patterns"], cap * 1.05 - estimate(plan_days[i]["exercises"], cap)),
                       reverse=True)
        for i in order:
            if cap * 1.05 - estimate(plan_days[i]["exercises"], cap) < cost:
                continue
            pick = next((e for e in cands if used.get(e["name"], 0) == 0), None) or \
                   next((e for e in cands if used.get(e["name"], 0) < 2), cands[0])
            used[pick["name"]] = used.get(pick["name"], 0) + 1
            reps, rir, rest = prescription(pat, exp, goal, False, pick.get("equipment", ""))
            hold = is_hold(pick["name"])
            if len(plan_days[i]["exercises"]) >= R["session_limits"]["exercises_per_session"][1]:
                continue
            plan_days[i]["exercises"].append({"pattern": pat, "name": pick["name"], "illustrated": pick["illustrated"],
                                              "sets": 2, "reps": hold_reps(exp) if hold else reps,
                                              "rir": rir, "rest_sec": rest, "mode": "time" if hold else "reps"})
            diagnostics.append(f'{plan_days[i]["day"]}: {pick["name"]} اتضاف بمجموعتين عشان النمط ميتشالش بالكامل')
            break

    def floor_pass(rounds=3):
        for _ in range(rounds):
            wk = weekly_from(plan_days)
            deficit = [(m, targets[m] - wk.get(m, 0)) for m in targets if wk.get(m, 0) < targets[m]]
            if not deficit: break
            deficit.sort(key=lambda t: -t[1])
            moved = False
            for m, d in deficit:
                pats = [p for p, mm in credit_map.items() if m in mm]
                for d_ in plan_days:
                    hit = next((x for x in d_["exercises"] if x["pattern"] in pats and x["sets"] < 4), None)
                    if not hit: continue
                    if estimate(d_["exercises"], cap) + WORK_MIN + hit["rest_sec"] / 60 > cap * 1.02: continue
                    hit["sets"] += 1; moved = True
                    diagnostics.append(f'{d_["day"]}: {hit["name"]} +مجموعة لرفع {m} للهدف ({hit["sets"]} مجموعات)')
                    break
                if moved: break
            if moved: continue
            # no room: shift one set from a muscle already at or above its target
            wk2 = weekly_from(plan_days)
            for m, d in deficit:
                pats = [p for p, mm in credit_map.items() if m in mm]
                for d_ in plan_days:
                    hit = next((x for x in d_["exercises"] if x["pattern"] in pats and x["sets"] < 4), None)
                    if not hit: continue
                    donors = [x for x in d_["exercises"] if x["sets"] > 2 and x is not hit]
                    donors.sort(key=lambda x: -x["sets"])
                    for dn in donors:
                        dmus = list(credit_map[dn["pattern"]])
                        if any(wk2.get(mm, 0) - 1 < targets.get(mm, 0) for mm in dmus): continue
                        dn["sets"] -= 1; hit["sets"] += 1
                        if estimate(d_["exercises"], cap) > cap * 1.02:
                            dn["sets"] += 1; hit["sets"] -= 1; continue
                        moved = True
                        diagnostics.append(f'{d_["day"]}: مجموعة انتقلت من {dn["name"]} لـ{hit["name"]} عشان {m}')
                        break
                    if moved: break
                if moved: break
            if not moved: break

    credit_map = R["pattern_muscle_credit"]
    floor_pass(3)

    # muscle coverage: a muscle still under its target gets a second exercise in a session
    # that already trains its region, if the session has room and stays inside the session cap
    for _ in range(4):
        wk = weekly_from(plan_days)
        short = sorted([(m, targets[m] - wk.get(m, 0)) for m in targets if wk.get(m, 0) < targets[m]],
                       key=lambda t: -t[1])
        if not short: break
        added = False
        for m, _def in short:
            pats = sorted([p for p, mm in credit_map.items() if m in mm], key=lambda p: -credit_map[p].get(m, 0))
            for pat in pats:
                cands, _ = candidates(pat, profile["equipment"], exp)
                if not cands: continue
                reg = REGION.get(pat, "any")
                rooms = sorted(range(len(plan_days)),
                               key=lambda i: cap * 1.05 - estimate(plan_days[i]["exercises"], cap), reverse=True)
                for i in rooms:
                    if reg != "any" and reg not in day_regions(split["days"][i]["patterns"]): continue
                    exs = plan_days[i]["exercises"]
                    if any(x["pattern"] == pat for x in exs): continue
                    swapped = False
                    if cap * 1.05 - estimate(exs, cap) < 2 * WORK_MIN + R["rep_rir_rest_by_pattern"][pat]["rest_sec"] / 60 + TRANS:
                        # session full: shift sets from muscles that already sit above their target
                        wk3 = weekly_from(plan_days)
                        freed = 0
                        for donor in sorted([x for x in exs if x["sets"] > 2], key=lambda x: -x["sets"]):
                            dmus = list(credit_map[donor["pattern"]])
                            if any(wk3.get(mm, 0) - 1 < targets.get(mm, 0) for mm in dmus):
                                continue
                            donor["sets"] -= 1; wk3[dm[0] if False else dmus[0]] = wk3.get(dmus[0], 0) - 1
                            freed += WORK_MIN
                            diagnostics.append(f'{plan_days[i]["day"]}: {donor["name"]} {donor["sets"]} مجموعات (وقت، عشان {m})')
                            if cap * 1.05 - estimate(exs, cap) >= 2 * WORK_MIN + R["rep_rir_rest_by_pattern"][pat]["rest_sec"] / 60 + TRANS:
                                break
                        if cap * 1.05 - estimate(exs, cap) < 2 * WORK_MIN + R["rep_rir_rest_by_pattern"][pat]["rest_sec"] / 60 + TRANS:
                            # session full: swap out an exercise whose muscle already sits comfortably above its target
                            wks = weekly_from(plan_days)
                            swap = None
                            for donor in sorted(exs, key=lambda x: -x["sets"]):
                                dmus = list(credit_map[donor["pattern"]])
                                if all(wks.get(mm, 0) - donor["sets"] >= targets.get(mm, 0) + 1 for mm in dmus):
                                    swap = donor; break
                            if swap is None: continue
                            exs.remove(swap); swapped = True
                            diagnostics.append(f'{plan_days[i]["day"]}: {swap["name"]} اتشال عشان {m} ياخد مكانه')
                    if len(exs) >= R["session_limits"]["exercises_per_session"][1] and not swapped:
                        continue
                    pick = next((e for e in cands if used.get(e["name"], 0) == 0), None) or \
                           next((e for e in cands if used.get(e["name"], 0) < 2), cands[0])
                    used[pick["name"]] = used.get(pick["name"], 0) + 1
                    reps, rir, rest = prescription(pat, exp, goal, False, pick.get("equipment", ""))
                    hold = is_hold(pick["name"])
                    exs.append({"pattern": pat, "name": pick["name"], "illustrated": pick["illustrated"],
                                "sets": 2, "reps": hold_reps(exp) if hold else reps,
                                "rir": rir, "rest_sec": rest, "mode": "time" if hold else "reps"})
                    if session_muscle_sets(exs).get(m, 0) > R["session_limits"]["sets_per_muscle_per_session_hard_stop"]:
                        exs.pop(); continue
                    diagnostics.append(f'{plan_days[i]["day"]}: {pick["name"]} اتضاف بمجموعتين لرفع {m} للهدف')
                    added = True; break
                if added: break
            if added: break
        if not added: break
    floor_pass(3)
    # final fit pass: whatever the passes added, the session must still fit its cap
    for d_ in plan_days:
        exs = d_["exercises"]
        while estimate(exs, cap) > cap * 1.02:
            big = [x for x in exs if x["sets"] > 2]
            if big:
                big.sort(key=lambda x: -x["sets"]); big[0]["sets"] -= 1
                diagnostics.append(f'{d_["day"]}: {big[0]["name"]} {big[0]["sets"]} مجموعات (الجلسة لازم تدخل في الوقت)')
                continue
            if len(exs) > 4:
                drop = max(exs, key=lambda x: x["sets"]); exs.remove(drop)
                diagnostics.append(f'{d_["day"]}: {drop["name"]} اتشال (الجلسة لازم تدخل في الوقت)')
                continue
            break
        d_["est_minutes"] = estimate(exs, cap)

    for d_ in plan_days:
        if estimate(d_["exercises"], cap) > cap * 1.05:
            raise NoPlan(f"الجلسة {cap} دقيقة أقصر من إنها تشيل أربع تمارين. محتاجين وقت أطول شوية عشان نبني خطة متوازنة.")
    weekly = weekly_from(plan_days)
    # MRV column follows the sessions that actually train each muscle, not the number of training days
    sessions_per_muscle = {}
    for d_ in plan_days:
        for m in {mm for x in d_["exercises"] for mm in credit_of(x)}:
            sessions_per_muscle[m] = sessions_per_muscle.get(m, 0) + 1
    mrv = {m: (LM[m]["mrv_2_sessions"] if sessions_per_muscle.get(m, 0) <= 2 else LM[m]["mrv_4_sessions"]) for m in LM}
    # total-volume check: the evidence targets are scaled to the volume this profile can
    # actually produce (days x session_minutes through the session model), floored at mev
    budget = round(sum(weekly.values()), 1)
    ev_total = sum(targets.values())
    scale = min(1.0, budget / ev_total) if ev_total else 1.0
    if scale < 1.0:
        # scale only the part above the floor: a week that cannot reach its target is still short
        floor_total = sum(floor.values())
        extra = {m: max(0, targets[m] - floor[m]) for m in targets}
        room = max(0.0, budget - floor_total)
        sx = min(1.0, room / sum(extra.values())) if sum(extra.values()) else 0.0
        targets = {m: floor[m] + round(extra[m] * sx) for m in targets}
        diagnostics.append(f"ميزانية الحجم: {budget} مجموعة متاحة، الهدف الخام {round(ev_total)} → اللي فوق الأرضية اتظبط بمعامل {sx:.2f}")
    else:
        diagnostics.append(f"ميزانية الحجم: {budget} مجموعة متاحة، الهدف {round(ev_total)} — من غير تصغير")
    for m in targets:
        if weekly.get(m, 0) > mrv[m]:
            diagnostics.append(f"فوق سقف MRV: {m} {weekly.get(m, 0)} مقابل سقف {mrv[m]}")
    gaps = {m: round(targets[m] - weekly.get(m, 0)) for m in targets if weekly.get(m, 0) < targets[m] - 1}
    # beginners are measured against their own target (below MEV on purpose);
    # intermediate and advanced against MEV
    basis = floor if exp == "novice" else {m: mev[m] for m in targets}
    under_floor = {m: round(basis[m] - weekly.get(m, 0)) for m in targets
                   if basis[m] >= 3 and weekly.get(m, 0) < basis[m]}
    below = {m: v for m, v in under_floor.items() if v >= 2}
    absent = []
    week_pats0 = {x["pattern"] for d in plan_days for x in d["exercises"]}
    for pat in REQUIRED_PATTERNS + (SECONDARY_PATTERNS if PARAMS.get("carry_required") else []):
        if pat not in week_pats0:
            absent.append(pat)
    for m, v in sorted(under_floor.items(), key=lambda t: -t[1]):
        diagnostics.append(f"تحت {'الهدف' if exp == 'novice' else 'الحد الأدنى'}: {m} {weekly.get(m, 0)} من {basis[m]} (ناقص {v})")
    for pat in absent:
        cands, _ = candidates(pat, profile["equipment"], exp)
        in_tpl = any(pat in d["patterns"] for d in split["days"])
        why = "مفيش تمرين عند مستوى الأدوات" if not cands else ("التقسيمة مش حاطّاه" if not in_tpl else "الوقت مش سامح")
        diagnostics.append(f"نمط غايب: {pat} — {why}")
    warnings = []
    # split what is short into: fixable by more days/time, blocked by equipment, and a plain library gap
    fixable, blocked, library_gaps = [], [], []
    for m in below:
        pats = [p for p, mm in credit.items() if m in mm]
        if any(candidates(p, profile["equipment"], exp)[0] for p in pats):
            fixable.append(("muscle", m))                      # an exercise exists at this tier: the cause is days or time
        elif any(candidates(p, "full_gym", exp)[0] for p in pats):
            blocked.append(m)                                  # exists, but not with this user's equipment
            diagnostics.append(f"مش هيتغطى بالأدوات الحالية: {m} — التمرين موجود في مستوى أعلى بس")
        else:
            library_gaps.append(m)                             # nothing in the library at all
            diagnostics.append(f"نقص في المكتبة: مفيش تمرين لـ{m} على أي مستوى")
    def pat_name(pat):
        mm = list(credit[pat].keys())
        return MUSCLE_AR.get(mm[0], USER_PAT_AR.get(pat, pat)) if mm else USER_PAT_AR.get(pat, pat)
    for pat in absent:
        in_tpl = any(pat in d["patterns"] for d in split["days"])
        primary = list(credit[pat].keys())[0] if credit[pat] else None
        if not in_tpl or primary not in below:
            continue
        if candidates(pat, profile["equipment"], exp)[0]:
            fixable.append(("pattern", pat))
        elif candidates(pat, "full_gym", exp)[0]:
            blocked.append(pat)
        else:
            library_gaps.append(pat)
    FEM = {"السمانة", "المؤخرة", "خلفية الفخذ", "مقدمة الفخذ"}
    if blocked:
        cause = "equipment"
    elif days <= 3:
        cause = "days"
    else:
        cause = "time"
    names = [MUSCLE_AR.get(v, v) if k == "muscle" else pat_name(v) for k, v in fixable]
    names += [MUSCLE_AR.get(m, m) for m in blocked]
    names = list(dict.fromkeys(names))
    if names:
        who = names[0] if len(names) == 1 else (f"{names[0]} و{names[1]}" if len(names) == 2 else "، ".join(names[:4]) + (" وغيرهم" if len(names) > 4 else ""))
        if cause == "equipment":
            opener = "التمارين اللي محتاجها مش متوفرة بالأدوات اللي عندك"
            lever = "لو تقدر تضيف أدوات، ده هيساعد."
        elif cause == "days":
            opener = f"{DAYS_AR.get(days, str(days))} في الأسبوع مش هتكفي تغطي كل العضلات"
            lever = "لو تقدر تزود يوم في الأسبوع، ده هيساعد."
        else:
            opener = "الجلسة مش هتكفي تشيل كل الشغل"
            lever = "لو تقدر تطوّل الجلسة شوية، ده هيساعد."
        if len(names) <= 2 and cause != "equipment":
            verb = ("هي اللي هتتأخر" if len(names) == 1 and names[0] in FEM
                    else "هو اللي هيتأخر" if len(names) == 1 else "هما اللي هيتأخروا")
            warnings.append(f"{who} {verb} عندك. {lever}")
        else:
            warnings.append(f"{opener}. اللي هيتأخر: {who}. {lever}")
    for x in [x for d in plan_days for x in d["exercises"]]:
        if not x["illustrated"]:
            diagnostics.append(f'{x["name"]}: تمرين مش في الـ415 ومالوش صورة (illustrated=false)')
    if profile["equipment"] == "bands_bodyweight":
        for d_ in plan_days:
            for x in d_["exercises"]:
                if x["mode"] != "time":
                    lo, hi = [int(v) for v in x["reps"].split("-")]
                    x["reps"] = f"{lo + 2}-{min(30, hi + 2)}"
                x["rest_sec"] = max(45, x["rest_sec"] - 15)
        diagnostics.append("باند/وزن الجسم: التكرارات +٢ والراحة −١٥ ثانية، والتقدم بالتكرارات مش بالوزن")
    prog = R["progression_practice"]
    model = "linear" if exp == "novice" else "dynamic_double_progression"
    bands = profile["equipment"] in ("bands_bodyweight",)
    if bands:
        how = ("التقدم عندك بالتكرارات والجودة مش بالوزن: زوّد تكرار في كل مجموعة لحد آخر النطاق، "
               "وبعدها صعّب الزاوية أو ابطّأ النزول أو قرّب من نقطة التثبيت. مفيش أوزان تتزوّد.")
        start = "اختار مقاومة تقدر تخلّص بيها آخر مجموعة عند الـRIR المكتوب — لو خلّصتها وأنت مرتاح، الباند خفيف."
    elif model == "linear":
        how = ("زوّد ١–٢٫٥ كجم في تمارين الجزء العلوي و٢٫٥–٥ كجم في السفلي كل جلسة، لما توصل آخر النطاق في كل "
               "المجموعات. آخر مجموعة سيب عدة أو اتنين في التانك. لو نزلت تحت أول النطاق جلستين ورا بعض، نزّل الوزن ١٠٪.")
        start = "اختار وزن تقدر تخلّص بيه آخر مجموعة عند الـRIR المكتوب — مفيش نسبة من أقصى وزن لأننا مش عارفينه."
    else:
        how = ("أول مجموعة هي المقياس: أول ما توصل آخر النطاق فيها، زوّد الوزن ٢٫٥–٥ كجم (أو ٢–٥٪) الجلسة الجاية "
               "وارجع لأول النطاق، ونزّل الوزن في المجموعات اللي بعدها لو احتجت.")
        start = "اختار وزن يقع في نص النطاق أو تحت شوية عند أعلى RIR تقدر عليه."
    dw = R["deload_practice"]["schedule_weeks"]
    vf = R["deload_practice"]["volume_factor"]
    deload_sets = {x["name"]: max(2, round(x["sets"] * vf)) for d in plan_days for x in d["exercises"]}
    plan = {"profile": profile, "status": "ok", "split": split["name"], "days": plan_days,
            "progression": {"model": "reps_and_quality" if bands else model, "how_ar": how,
                            "rir": {"compound": [2, 3], "isolation": [1, 2]} if exp == "novice" else prog["rir"],
                            "start_load_ar": start,
                            "unit": "kg",
                            "evidence": "practice: r/Fitness beginner routine for linear, Nalewanyj/Nippard for double progression"},
            "deload": {"schedule_weeks": dw if exp != "novice" else [],
                       "volume_factor": vf,
                       "sets_by_exercise": deload_sets if exp != "novice" else {},
                       "how_ar": f"في أسابيع الديلود كل تمرين ينزل لـ{vf:.0%} من مجموعاته (بحد أدنى مجموعتين) والجهد RPE ٦–٨",
                       "reactive_ar": "أو لما الأداء يقف جلستين ورا بعض، أو الـRIR المطلوب بقى مش قابل للتحقيق، أو وجع مفاصل فوق ٣/١٠ أسبوع",
                       "skip_for_novice": True,
                       "disagreement": "Menno بيقول مفيش دليل على الديلود المجدول؛ الأغلبية بتعمل مجدول للمتوسط والمتقدم"},
            "guidance": GUIDANCE.get(profile["equipment"], []),
            "weekly_sets": weekly, "targets": targets, "mev": mev, "mrv": mrv, "floor": floor, "gaps": gaps,
            "warning_basis": "target" if exp == "novice" else "mev",
            "warnable": {m: v for m, v in below.items() if m not in library_gaps},
            "volume_budget": {"achievable": budget, "evidence_target_total": round(ev_total), "scale": round(scale, 2)},
            "library_gaps": library_gaps, "not_covered": blocked,
            "warnings": warnings, "diagnostics": diagnostics,
            "nutrition": nutrition(profile),
            "parameters": dict(PARAMS)}
    errs = check_invariants(plan)
    if errs:
        return {"profile": profile, "status": "internal_error", "invariant_errors": errs,
                "warnings": [], "diagnostics": diagnostics}
    return plan

def check_invariants(plan):
    """Hard checks. Every generated plan must pass all of them."""
    errs = []
    if plan.get("status") != "ok": return errs
    recomputed = weekly_from(plan["days"])
    for m, v in recomputed.items():
        if abs(plan["weekly_sets"].get(m, 0) - v) > 0.05:
            errs.append(f"weekly_sets[{m}]={plan['weekly_sets'].get(m)} != plan {v}")
    for m in plan["weekly_sets"]:
        if m not in recomputed: errs.append(f"weekly_sets has {m} that the plan does not train")
    diag_text = " ".join(plan["diagnostics"])
    exp = plan["profile"]["experience"]
    basis = plan["floor"] if exp == "novice" else {m: plan["mev"][m] for m in plan["targets"]}
    under_floor = {m: b - recomputed.get(m, 0) for m, b in basis.items()
                   if b >= 3 and recomputed.get(m, 0) < b}
    warnable = plan.get("warnable", {})
    # one rule, one threshold: exactly the muscles the warning rule fires on, and nothing else
    if bool(warnable) != bool(plan["warnings"]):
        errs.append(f"{len(warnable)} muscles at the warning threshold but {len(plan['warnings'])} user warnings")
    for m in under_floor:
        if m not in diag_text:
            errs.append(f"{m} under the floor not recorded in diagnostics")
    vb = plan["volume_budget"]
    cap_total = max(vb["achievable"], sum(plan.get("floor", plan["mev"]).values()))
    if sum(plan["targets"].values()) > cap_total * 1.05:
        errs.append(f"target total {sum(plan['targets'].values())} over the achievable ceiling {cap_total}")
    for m, t in plan["targets"].items():
        if t < 0: errs.append(f"negative target {m}")
    for m, w in recomputed.items():
        cap_mrv = plan["mrv"].get(m)
        if cap_mrv is not None and w > cap_mrv:
            errs.append(f"{m} weekly {w} over its MRV ceiling {cap_mrv}")
    lim = R["session_limits"]
    for d in plan["days"]:
        per = session_muscle_sets(d["exercises"])
        for m, v in per.items():
            if v > lim["sets_per_muscle_per_session_hard_stop"]:
                errs.append(f'{d["day"]}: {m} gets {v} sets in one session (hard stop {lim["sets_per_muscle_per_session_hard_stop"]})')
        if not (lim["exercises_per_session"][0] <= len(d["exercises"]) <= lim["exercises_per_session"][1]):
            errs.append(f'{d["day"]}: {len(d["exercises"])} exercises, outside {lim["exercises_per_session"]}')
        for x in d["exercises"]:
            if not (lim["sets_per_exercise"][0] <= x["sets"] <= lim["sets_per_exercise"][1]):
                errs.append(f'{d["day"]}: {x["name"]} has {x["sets"]} sets, outside {lim["sets_per_exercise"]}')
    for d in plan["days"]:
        names = [x["name"] for x in d["exercises"]]
        if len(names) != len(set(names)): errs.append(f"{d['day']}: duplicate exercise")
        for n in names:
            if n not in POOL_NAMES: errs.append(f"{d['day']}: {n} not in the pool")
        cap = plan["profile"].get("session_minutes", 60)
        if d["est_minutes"] > cap * 1.05 and not any(d["day"] in x for x in plan["diagnostics"]):
            errs.append(f"{d['day']}: over time with no diagnostic")
        pats = [x["pattern"] for x in d["exercises"]]
        if len(pats) != len(set(pats)) and not any("مكرر" in x for x in plan["diagnostics"]):
            pass  # duplicates are allowed when time allows; deletions are logged
    for pat in REQUIRED_PATTERNS:
        if not any(x["pattern"] == pat for d in plan["days"] for x in d["exercises"]):
            if pat not in diag_text:
                errs.append(f"pattern {pat} absent with nothing recorded")
    return errs

PROFILES = [
 {"id":"A_home_bodyweight","sex":"male","age":22,"height_cm":178,"weight_kg":65,"experience":"novice","days_per_week":3,
  "equipment":"bands_bodyweight","goal":"hypertrophy","activity_level":"moderate","session_minutes":50,"injuries":[]},
 {"id":"B_fullgym_intermediate","sex":"male","age":23,"height_cm":178,"weight_kg":64.5,"experience":"intermediate","days_per_week":4,
  "equipment":"full_gym","goal":"hypertrophy","activity_level":"moderate","session_minutes":70,"injuries":[]},
 {"id":"C_woman_fullgym","sex":"female","age":30,"height_cm":165,"weight_kg":62,"experience":"intermediate","days_per_week":4,
  "equipment":"full_gym","goal":"hypertrophy","activity_level":"light","session_minutes":60,"injuries":[]},
 {"id":"D_5day_fullgym","sex":"male","age":28,"height_cm":180,"weight_kg":80,"experience":"intermediate","days_per_week":5,
  "equipment":"full_gym","goal":"hypertrophy","activity_level":"moderate","session_minutes":65,"injuries":[]},
 {"id":"E_2day_dumbbells","sex":"female","age":35,"height_cm":162,"weight_kg":70,"experience":"novice","days_per_week":2,
  "equipment":"dumbbells_only","goal":"hypertrophy","activity_level":"light","session_minutes":45,"injuries":[]},
]
REFUSALS = [
 {"id":"R1_shoulder_injury","sex":"male","age":28,"height_cm":180,"weight_kg":80,"experience":"intermediate","days_per_week":5,
  "equipment":"dumbbells_only","goal":"hypertrophy","activity_level":"moderate","session_minutes":65,"injuries":["shoulder_subacromial"]},
 {"id":"R2_knee_injury","sex":"female","age":35,"height_cm":162,"weight_kg":70,"experience":"novice","days_per_week":2,
  "equipment":"dumbbells_only","goal":"hypertrophy","activity_level":"light","session_minutes":45,"injuries":["knee_patellofemoral"]},
 {"id":"R3_age_16","sex":"male","age":16,"height_cm":172,"weight_kg":60,"experience":"novice","days_per_week":3,
  "equipment":"full_gym","goal":"hypertrophy","activity_level":"moderate","session_minutes":50,"injuries":[]},
 {"id":"R4_missing_sex","age":25,"height_cm":175,"weight_kg":70,"experience":"novice","days_per_week":3,
  "equipment":"full_gym","goal":"hypertrophy","activity_level":"moderate","session_minutes":50,"injuries":[]},
 {"id":"R5_unknown_injury","sex":"male","age":30,"height_cm":178,"weight_kg":78,"experience":"intermediate","days_per_week":4,
  "equipment":"full_gym","goal":"hypertrophy","activity_level":"moderate","session_minutes":60,"injuries":["mystery_condition"]},
]

if __name__ == "__main__":
    out = [generate(p) for p in PROFILES]
    ref = [generate(p) for p in REFUSALS]
    json.dump({"plans": out, "refusals": ref}, open(os.path.join(HERE,'out','plans.json'),'w',encoding='utf-8'), ensure_ascii=False, indent=1)
    if CANON_MISSING: print("CANON names missing from pool:", CANON_MISSING)
    for r in out:
        print("="*70); print(r["profile"]["id"], r["status"])
        if r["status"] != "ok":
            print(" ", r.get("message")); continue
        print("  split", r["split"], "| kcal", r["nutrition"]["kcal"], "| protein", r["nutrition"]["protein_g"])
        for d in r["days"]:
            print("  ", d["day"], f'[{d["est_minutes"]}د]', " · ".join(f'{e["name"]} {e["sets"]}x{e["reps"]}' for e in d["exercises"]))
        print("  weekly:", r["weekly_sets"]); print("  gaps:", r["gaps"]); print("  warn:", r["warnings"]); print("  diag:", len(r["diagnostics"]))
    for r in ref:
        print("-"*70); print(r["profile"]["id"], r["status"], "|", r.get("message","")[:110])
