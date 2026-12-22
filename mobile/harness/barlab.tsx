/**
 * Bar lab: every progress bar the app draws, at the percentages that break bars.
 *
 * 0 and 120 are the clamp cases, 1 is the invisible case, 99 and 100 are the
 * edge cases. Each one renders on its own labelled card so a screenshot of one
 * element is a complete piece of evidence.
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { View, Text, StyleSheet } from 'react-native';
import { ThemeProvider } from '../lib/theme/ThemeProvider';
import { ProgressBar, LabeledProgressBar, GoalBar, SegmentedProgress } from '../lib/components/progress';
import { GlassPanel } from '../lib/components/surface';
import { Track } from '../gallery/home';

const CASES = [0, 1, 50, 99, 100, 120];

function Case({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <View testID={id} style={styles.case}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.body}>{children}</View>
    </View>
  );
}

function Lab() {
  return (
    <ThemeProvider direction="rtl">
      <View style={styles.page}>
        {CASES.map((p) => (
          <Case key={`lib-${p}`} id={`lib-${p}`} title={`ProgressBar ${p}%`}>
            <ProgressBar percent={p} />
          </Case>
        ))}
        {CASES.map((p) => (
          <Case key={`track-${p}`} id={`track-${p}`} title={`Track ${p}%`}>
            <Track value={p / 100} />
          </Case>
        ))}
        <Case id="goal-50" title="GoalBar 50%">
          <GoalBar label="مياه" done={1.5} total={3} unit="لتر" />
        </Case>
        <Case id="labeled-50" title="LabeledProgressBar 50%">
          <LabeledProgressBar label="سعرات" percent={50} value="1,470 / 2,940" />
        </Case>
        <Case id="goal-100" title="GoalBar 100%">
          <GoalBar label="خطوات" done={10000} total={10000} />
        </Case>
        <Case id="segments" title="SegmentedProgress 5/10">
          <SegmentedProgress segments={10} done={5} />
        </Case>
        <Case id="in-card" title="Track inside a card (clipping check)">
          <GlassPanel padding="lg" intensity={50} style={{ width: '100%' }}>
            <View style={{ gap: 8 }}>
              <Text style={styles.title}>مياه متبقية</Text>
              <Track value={1} />
            </View>
          </GlassPanel>
        </Case>
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, backgroundColor: '#1C1F22' },
  case: { width: 358, backgroundColor: '#22262A', borderRadius: 12, padding: 14, gap: 10 },
  title: { color: '#B8BEC4', fontSize: 12, fontFamily: 'IBMPlexSansArabic' },
  body: { gap: 6 },
});

createRoot(document.getElementById('root')!).render(<Lab />);
