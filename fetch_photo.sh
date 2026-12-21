#!/bin/bash
set -u
cd /tmp/cand
# full-size versions
curl -sS --max-time 30 -A "Mozilla/5.0" -o big1.jpg "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1400&q=85&fm=jpg"
curl -sS --max-time 30 -A "Mozilla/5.0" -o big4.jpg "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=1400&q=85&fm=jpg"
for n in 1 4; do
  convert big$n.jpg -resize 390x430^ -gravity center -extent 390x430 crop$n.jpg
done
montage crop1.jpg crop4.jpg -tile 2x1 -geometry +8+8 -background '#111' /tmp/cand/hero.jpg
cp /tmp/cand/hero.jpg /downloads/hero.jpg
identify big1.jpg big4.jpg crop1.jpg crop4.jpg | sed 's/ .*JPEG/ JPEG/'
