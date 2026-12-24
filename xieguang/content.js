/* 換客戶時先改這裡。文字在 index.html；房間模型由 tools/build_room.py 產生。 */
window.STUDIO = {
  /* 一天的光，每 3 小時一個時段，對應 index.html 的一個段落。
     az 太陽偏左右幾度、el 仰角、sun 陽光顏色、power 強度、open 捲簾拉開多少、amb 環境光、sky 窗外、
     ink／paper 疊在畫面上的文字色與底色、cam 鏡頭 [位置, 看哪裡, 視角]，m 是直式螢幕用的鏡頭 */
  day: [
    { t: 6, az: -7, el: 9, sun: '#ffab7e', power: 15, open: 0, amb: .10, sky: '#3b4257', ink: '#ECE9E2', paper: '#14161A', cam: [[.42, 2.3, -2.78], [-.05, 0, .62], 38], m: [[0, 6.2, -1.9], [0, 0, .9], 62] },
    { t: 9, az: -30, el: 31, sun: '#ffe9cf', power: 9, open: .62, amb: .36, sky: '#b9cfdf', ink: '#14161A', paper: '#DCDDD9', cam: [[1.6, 1.38, 1.9], [-1.25, 1.0, -3.2], 47], m: [[.9, 1.75, 2.4], [.1, .9, -3.2], 62] },
    { t: 12, az: 3, el: 57, sun: '#fff8ee', power: 8, open: 1, amb: .52, sky: '#c9dcea', ink: '#14161A', paper: '#DCDDD9', cam: [[6.17, 12.35, 8.02], [2.87, .85, -1.04], 30], m: [[7, 14, 0], [3.4, 0, 0], 50] },
    { t: 15, az: 31, el: 39, sun: '#ffeacb', power: 8.5, open: 1, amb: .42, sky: '#bcd2e2', ink: '#14161A', paper: '#DCDDD9', cam: [[1.75, .52, .95], [-.95, .25, -2.6], 46], m: [[1.2, 1.0, 1.2], [-.6, .1, -2.4], 60] },
    { t: 18, az: 50, el: 8, sun: '#ff8442', power: 13, open: 1, amb: .13, sky: '#e8a376', ink: '#ECE9E2', paper: '#14161A', cam: [[1.35, 1.3, 1.55], [-2.4, 1.0, -.75], 46], m: [[2.1, 1.5, 2.6], [-1.8, 1.0, -.6], 64] },
    { t: 21, az: 64, el: -6, sun: '#ff6a30', power: 0, open: 1, amb: .03, sky: '#0d1220', ink: '#ECE9E2', paper: '#14161A', cam: [[.75, 1.25, -.75], [-1.75, .8, 1.5], 42], m: [[1.3, 1.5, -1.4], [-1.6, .9, 1.6], 60] },
  ],
  floors: { oak: '橡木', terrazzo: '磨石子', concrete: '水泥' },
};
