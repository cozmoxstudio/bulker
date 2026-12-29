/**
 * A throwaway harness: three NumberFields, the way «ابنِ خطتك» stacks them.
 *
 * It exists so the unit column can be measured instead of argued about. The page
 * prints the numbers it measures into a <pre>, so `chrome --dump-dom` returns them
 * without a driver.
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { View } from 'react-native';
import { ThemeProvider } from '../lib/theme/ThemeProvider';
import { NumberField } from '../lib/components/inputs';

function Page() {
  const [age, setAge] = React.useState(23);
  const [height, setHeight] = React.useState(178);
  const [weight, setWeight] = React.useState(64.5);
  return (
    <View style={{ width: 320, padding: 16, gap: 12 }}>
      <View testID="row-age">
        <NumberField value={age} onChange={setAge} min={10} max={90} suffix="سنة" />
      </View>
      <View testID="row-height">
        <NumberField value={height} onChange={setHeight} min={120} max={220} suffix="سم" />
      </View>
      <View testID="row-weight">
        <NumberField value={weight} onChange={setWeight} min={35} max={200} suffix="كجم" />
      </View>
    </View>
  );
}

createRoot(document.getElementById('root')!).render(
  <ThemeProvider direction="rtl">
    <Page />
  </ThemeProvider>,
);
