import { paletteFor } from './practiceColors';
import { bottomPalette, FACE_COLOR } from './colorScheme';
import { COLOR_NAME_ZH } from './recognition';
import type { PreparedSetup } from './practiceTarget';
export function practiceInstructions(setup: PreparedSetup, selfRecognition = false): string {
  const p = setup.version === 1 ? bottomPalette(setup.bottom) : paletteFor(setup.colors);
  const frame = COLOR_NAME_ZH[FACE_COLOR[p.U]] + '顶、' + COLOR_NAME_ZH[FACE_COLOR[p.D]] + '底、' + COLOR_NAME_ZH[FACE_COLOR[p.F]] + '前';
  if (setup.version === 3) {
    return '二阶没有中心：还原态白面朝上、绿面朝前；打乱后' + (setup.observation ? '转 ' + setup.observation : '保持不转') + '（' + frame + '）。';
  }
  const roux = setup.version === 2 && setup.colors.method === 'roux';
  const bridges = roux ? '；左' + COLOR_NAME_ZH[FACE_COLOR[p.L]] + ' · 右' + COLOR_NAME_ZH[FACE_COLOR[p.R]] : '';
  if (selfRecognition) {
    return '白色中心朝上、绿色中心朝前起手。打乱后' + (setup.observation ? '转 ' + setup.observation : '保持不转') +
      '（' + frame + bridges + '）。' + (roux ? '保留中层偏移。' : '');
  }
  return '白色中心朝上、绿色中心朝前起手；做完按观察持法 ' + (setup.observation || '保持不转') +
    '，对照图解（' + frame + bridges + '；Roux 中心偏移照图保留）。';
}
