/* 換客戶時先改這裡：顏色與互動數字。文字內容在 index.html，畫面在 frames/。 */
window.SHOP = {
  hero: { count: 30, bg: '#F6C3CB', ink: '#5A1728' }, // 首屏：完整 → 拉開
  // 每一步的張數、疊在畫面上的底色、文字色；順序同 index.html 的步驟
  steps: [
    { id: 'soak', count: 32, bg: '#D3DEDC', ink: '#5A1728' },
    { id: 'steam', count: 32, bg: '#EBC3C8', ink: '#5A1728' },
    { id: 'pound', count: 24, bg: '#4A101E', ink: '#FCFCFA' },
    { id: 'wrap', count: 36, bg: '#E9B878', ink: '#4A1020' },
    { id: 'powder', count: 36, bg: '#E4E3E0', ink: '#5A1728' },
  ],
  end: { bg: '#FCFCFA', ink: '#5A1728' },
  poundGoal: 600, // 一臼要搗幾下
};
