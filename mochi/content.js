/* 換客戶時先改這裡：顏色與互動數字。文字內容在 index.html。 */
window.SHOP = {
  // 每個段落的底色與文字色，依捲動順序漸變
  tones: [
    { bg: '#F6C3CB', ink: '#5A1728' }, // 首屏：包裝紙的粉
    { bg: '#D9E7E6', ink: '#5A1728' }, // 泡米：水
    { bg: '#F6C3CB', ink: '#5A1728' }, // 蒸米
    { bg: '#5A1728', ink: '#FCFCFA' }, // 搗打：紅豆
    { bg: '#D79A4B', ink: '#4A1020' }, // 包餡：花生
    { bg: '#FCFCFA', ink: '#5A1728' }, // 裹粉：糯米
  ],
  shadow: '#5A1728', powder: '#D9A155', filling: '#B0702F',
  poundGoal: 600, // 一臼要搗幾下
};
