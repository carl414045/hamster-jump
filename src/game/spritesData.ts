/**
 * ============================================================================
 * 精靈字元矩陣資料（純程式碼像素圖，無任何外部圖檔）
 * ============================================================================
 * 每個精靈皆由等寬字元陣列定義，`.` 代表透明，其餘字元對應調色盤色票。
 * 輪廓皆使用各色系最深色（非純黑），無漸層與半透明邊緣。
 */

export type SpriteMatrix = readonly string[];

export interface CharacterSpritesData {
  run1: SpriteMatrix;
  run2: SpriteMatrix;
  jump: SpriteMatrix;
  faces: {
    normal: SpriteMatrix;
    laugh: SpriteMatrix;
    hurt: SpriteMatrix;
  };
  /** 臉部疊圖層在身體精靈中的錨點座標 (x, y) */
  faceAnchor: {
    run1: { x: number; y: number };
    run2: { x: number; y: number };
    jump: { x: number; y: number };
  };
}

export interface ObstacleSpritesData {
  S: SpriteMatrix;
  M: SpriteMatrix;
  L: SpriteMatrix;
}

/* ----------------------------------------------------------------------------
 * 1. 倉鼠（26×22 像素，側視四足奔跑）
 * 調色盤鍵值：O 輪廓, C 奶油, A 橘, D 深橘, P 腮紅/粉, E 眼鼻, W 高光
 * --------------------------------------------------------------------------*/
export const HAMSTER_SPRITES: CharacterSpritesData = {
  run1: [
    '..........................', // 00
    '...............OO...OO....', // 01
    '..............OPAO.OPAO...', // 02
    '........OOOOOOAAAAOAAAO...', // 03
    '......OOAAAAAAAAAAAAAAAOO.', // 04
    '.....OAAAAAAAAAAAAAAAAAAO.', // 05
    '....OAAAAAAAAAAAAAACCCCCO.', // 06
    '...OAAAAAAAAAAAAACCCCCCCOO', // 07
    '..OAAAAAAAAAAAAACCCCCCCCCO', // 08
    '.OOAAAAAAAAAAAACCCCCCCCCCO', // 09
    'OCOAAAAAAAAAACCCCCCCCCCCCO', // 10
    '.OOAAAAAAAAACCCCCCCCCCCCO.', // 11
    '..ODDDAAAAACCCCCCCCCCCOO..', // 12
    '...ODDDDDACCCCCCCCCCCOO...', // 13
    '....ODDDCCCCCCCCCCCCO.....', // 14
    '.....OCCCCCCCCCCCCCO......', // 15
    '......OOCCCCCCCCCOO.......', // 16
    '.....OAAOOOOOOOOOAAO......', // 17
    '....OAAO..OAAO.OAAO.OAAO..', // 18
    '....ODO....ODO.ODO...ODO..', // 19
    '.....OO....OO...OO....OO..', // 20
    '..........................', // 21 (ground contact row 20)
  ],
  run2: [
    '...............OO...OO....', // 00 (body bobs up 1px subtly for lively scurry)
    '..............OPAO.OPAO...', // 01
    '........OOOOOOAAAAOAAAO...', // 02
    '......OOAAAAAAAAAAAAAAAOO.', // 03
    '.....OAAAAAAAAAAAAAAAAAAO.', // 04
    '....OAAAAAAAAAAAAAACCCCCO.', // 05
    '...OAAAAAAAAAAAAACCCCCCCOO', // 06
    '..OAAAAAAAAAAAAACCCCCCCCCO', // 07
    '.OOAAAAAAAAAAAACCCCCCCCCCO', // 08
    'OCOAAAAAAAAAACCCCCCCCCCCCO', // 09
    '.OOAAAAAAAAACCCCCCCCCCCCO.', // 10
    '..ODDDAAAAACCCCCCCCCCCOO..', // 11
    '...ODDDDDACCCCCCCCCCCOO...', // 12
    '....ODDDCCCCCCCCCCCCO.....', // 13
    '.....OCCCCCCCCCCCCCO......', // 14
    '......OOCCCCCCCCCOO.......', // 15
    '.......OOOOOOOOOOO........', // 16
    '......OAAO.OAAO...OAAO....', // 17
    '.......OAAO.OAAO.OAAO.....', // 18
    '........ODO..ODO..ODO.....', // 19
    '........OO....OO...OO.....', // 20
    '..........................', // 21
  ],
  jump: [
    '..........................', // 00
    '...............OO...OO....', // 01
    '..............OPAO.OPAO...', // 02
    '........OOOOOOAAAAOAAAO...', // 03
    '......OOAAAAAAAAAAAAAAAOO.', // 04
    '.....OAAAAAAAAAAAAAAAAAAO.', // 05
    '....OAAAAAAAAAAAAAACCCCCO.', // 06
    '...OAAAAAAAAAAAAACCCCCCCOO', // 07
    '..OAAAAAAAAAAAAACCCCCCCCCO', // 08
    '.OOAAAAAAAAAAAACCCCCCCCCCO', // 09
    'OCOAAAAAAAAAACCCCCCCCCCCCO', // 10
    '.OOAAAAAAAAACCCCCCCCCCCCO.', // 11
    '..ODDDAAAAACCCCCCCCCCCOO..', // 12
    '...ODDDDDACCCCCCCCCCCOO...', // 13
    '....ODDDCCCCCCCCCCCCO.....', // 14
    '....OOCCCCCCCCCCCCCOO.....', // 15
    '...OAAOOCCCCCCCCCOOAAO....', // 16
    '..OAAO..OOOOOOOOO..OAAO...', // 17
    '.OADO...............OAAO..', // 18
    '.OOO.................OOO..', // 19
    '..........................', // 20
    '..........................', // 21
  ],
  faces: {
    // 7×5 臉部疊圖層（側視朝右）
    normal: [
      '..WE...',
      '..EE..E',
      '.PP..O.',
      '....OO.',
      '.......',
    ],
    laugh: [
      '..E....',
      '.E.E..E',
      'PP..OPO',
      '....PPP',
      '.....O.',
    ],
    hurt: [
      '.E.E...',
      '..E...E',
      '.E.E...',
      '....OO.',
      '...O..O',
    ],
  },
  faceAnchor: {
    run1: { x: 18, y: 8 },
    run2: { x: 18, y: 7 },
    jump: { x: 18, y: 8 },
  },
};

/* ----------------------------------------------------------------------------
 * 2. 熊貓（24×26 像素，圓胖雙腿直立奔跑，胸前深灰寬帶）
 * 調色盤鍵值：O 輪廓, W 白, S 白暗部, K 黑, G 深灰帶, N 鼻嘴, P 腮紅/口內
 * --------------------------------------------------------------------------*/
export const PANDA_SPRITES: CharacterSpritesData = {
  run1: [
    '........................', // 00
    '....OOO..........OOO....', // 01
    '...OKKKO..OOOO..OKKKO...', // 02
    '...OKKKOOWWWWWWOOKKKO...', // 03
    '....OOOWWWWWWWWWWWOOO...', // 04
    '....OOWWWWWWWWWWWWOO....', // 05
    '...OSWWWWWWWWWWWWWWWO...', // 06
    '...OSWWWWWWWWWWWWWWWO...', // 07
    '..OSWWWWWWWWWWWWWWWWWO..', // 08
    '..OSWWWWWWWWWWWWWWWWWO..', // 09
    '..OSWWWWWWWWWWWWWWWWWO..', // 10
    '..OSWWWWWWWWWWWWWWWWWO..', // 11
    '..OSWWWWWWWWWWWWWWWWWO..', // 12
    '...OSWWWWWWWWWWWWWWWO...', // 13
    '..OOGGGGGGGGGGGGGGGGOO..', // 14 (wide dark-gray shoulder/arm band)
    '.OKGGGGGGGGGGGGGGGGGGKO.', // 15
    '.OKGGGGGGGGGGGGGGGGGGKO.', // 16
    '..OOKKKKKKKKKKKKKKKKOO..', // 17
    '...OSWWWWWWWWWWWWWWWO...', // 18 (chubby white belly)
    '...OSWWWWWWWWWWWWWWWO...', // 19
    '....OSSWWWWWWWWWWWWOO...', // 20
    '.....OOSSWWWWWWWWOO.....', // 21
    '....OKKKOOOOOOOOOKKKO...', // 22 (alternating short black legs)
    '...OKKKO..........OKKKO.', // 23
    '...OKKO............OKKO.', // 24
    '....OO..............OO..', // 25
  ],
  run2: [
    '....OOO..........OOO....', // 00 (shifted UP by 1px!)
    '...OKKKO..OOOO..OKKKO...', // 01
    '...OKKKOOWWWWWWOOKKKO...', // 02
    '....OOOWWWWWWWWWWWOOO...', // 03
    '....OOWWWWWWWWWWWWOO....', // 04
    '...OSWWWWWWWWWWWWWWWO...', // 05
    '...OSWWWWWWWWWWWWWWWO...', // 06
    '..OSWWWWWWWWWWWWWWWWWO..', // 07
    '..OSWWWWWWWWWWWWWWWWWO..', // 08
    '..OSWWWWWWWWWWWWWWWWWO..', // 09
    '..OSWWWWWWWWWWWWWWWWWO..', // 10
    '..OSWWWWWWWWWWWWWWWWWO..', // 11
    '...OSWWWWWWWWWWWWWWWO...', // 12
    '..OOGGGGGGGGGGGGGGGGOO..', // 13
    '.OKGGGGGGGGGGGGGGGGGGKO.', // 14
    '.OKGGGGGGGGGGGGGGGGGGKO.', // 15
    '..OOKKKKKKKKKKKKKKKKOO..', // 16
    '...OSWWWWWWWWWWWWWWWO...', // 17
    '...OSWWWWWWWWWWWWWWWO...', // 18
    '....OSSWWWWWWWWWWWWOO...', // 19
    '.....OOSSWWWWWWWWOO.....', // 20
    '......OOKKO..OKKOO......', // 21 (legs swapped/mid-stride)
    '.......OKKKOOKKKO.......', // 22
    '.......OKKO..OKKO.......', // 23
    '........OO....OO........', // 24
    '........................', // 25
  ],
  jump: [
    '........................', // 00
    '....OOO..........OOO....', // 01
    '...OKKKO..OOOO..OKKKO...', // 02
    '...OKKKOOWWWWWWOOKKKO...', // 03
    '....OOOWWWWWWWWWWWOOO...', // 04
    '....OOWWWWWWWWWWWWOO....', // 05
    '...OSWWWWWWWWWWWWWWWO...', // 06
    '...OSWWWWWWWWWWWWWWWO...', // 07
    '..OSWWWWWWWWWWWWWWWWWO..', // 08
    '..OSWWWWWWWWWWWWWWWWWO..', // 09
    '..OSWWWWWWWWWWWWWWWWWO..', // 10
    '.OOSWWWWWWWWWWWWWWWWWO..', // 11
    'OKKOSWWWWWWWWWWWWWWWOOKO', // 12 (two round black arms raised on both sides!)
    'OKKKOSWWWWWWWWWWWWWOKKKO', // 13
    '.OKKGGGGGGGGGGGGGGGGKKO.', // 14
    '..OOGGGGGGGGGGGGGGGGOO..', // 15
    '...OOKKKKKKKKKKKKKKOO...', // 16
    '...OSWWWWWWWWWWWWWWWO...', // 17
    '...OSWWWWWWWWWWWWWWWO...', // 18
    '....OSSWWWWWWWWWWWWOO...', // 19
    '....OOKKO......OKKOO....', // 20 (legs tucked up!)
    '....OKKKO......OKKKO....', // 21
    '.....OOO........OOO.....', // 22
    '........................', // 23
    '........................', // 24
    '........................', // 25
  ],
  faces: {
    // 11×6 臉部疊圖層（含黑色橢圓眼圈，大笑為白色 ^ ^，受傷為白色 X）
    normal: [
      '.KKK...KKK.',
      'KKKK...KKKK',
      'KKWK...KKWK',
      '.KKK.N.KKK.',
      '....N.N....',
      '.....N.....',
    ],
    laugh: [
      '.KKK...KKK.',
      'KKWKK.KKWKK',
      'KWKWK.KWKWK',
      'PKKK.N.KKKP',
      '....PPP....',
      '.....P.....',
    ],
    hurt: [
      '.KKK...KKK.',
      'KWKWK.KWKWK',
      'KKWKK.KKWKK',
      'KWKWK.KWKWK',
      '.KKK.N.KKK.',
      '....N.N....',
    ],
  },
  faceAnchor: {
    run1: { x: 8, y: 7 },
    run2: { x: 8, y: 6 },
    jump: { x: 8, y: 7 },
  },
};

/* ----------------------------------------------------------------------------
 * 3. 小白熊（24×26 像素，原創設計：淡藍暗部、粉紅內耳、紅針織飄動圍巾）
 * 調色盤鍵值：O 淡藍灰輪廓, W 白, B 淡藍暗部, N 鼻眼, I 粉內耳, R 紅圍巾, D 圍巾暗部, P 腮紅/口內
 * --------------------------------------------------------------------------*/
export const POLAR_BEAR_SPRITES: CharacterSpritesData = {
  run1: [
    '........................', // 00
    '.....OOO........OOO.....', // 01
    '....OWWWO.OOOO.OWWWO....', // 02
    '....OWIWOOWWWWOOWIWO....', // 03 (pale pink inner ears!)
    '.....OOOWWWWWWWWOOO.....', // 04
    '.....OOWWWWWWWWWWWOO....', // 05
    '....OBWWWWWWWWWWWWWWO...', // 06
    '....OBWWWWWWWWWWWWWWO...', // 07
    '...OBWWWWWWWWWWWWWWWWO..', // 08
    '...OBWWWWWWWWWWWWWWWWOO.', // 09 (slightly protruding snout on right)
    '...OBWWWWWWWWWWWWWWWWWWO', // 10
    '...OBWWWWWWWWWWWWWWWWWWO', // 11
    '....OBWWWWWWWWWWWWWWWOO.', // 12
    '...OOORRRRRRRRRRRRRROO..', // 13 (red knitted scarf around neck)
    '.OORRRDRRDRRDRRDRRDRRO..', // 14 (scarf tail fluttering back-down on left)
    'ORRRROORRRRRRRRRRRRRO...', // 15
    'OODDO.OODDDDDDDDDDDOO...', // 16
    '.OOO..OBWWWWWWWWWWWWO...', // 17 (chubby white belly with icy-blue shade)
    '......OBWWWWWWWWWWWWO...', // 18
    '......OBBWWWWWWWWWWWO...', // 19
    '.......OBBWWWWWWWWWOO...', // 20
    '........OOBBWWWWWWOO....', // 21
    '......OOWWOOOOOOOOOWWO..', // 22 (short round white legs alternating)
    '.....OWBWO.........OWWO.', // 23
    '.....OWWO...........OWO.', // 24
    '......OO.............OO.', // 25
  ],
  run2: [
    '.....OOO........OOO.....', // 00 (shifted UP 1px!)
    '....OWWWO.OOOO.OWWWO....', // 01
    '....OWIWOOWWWWOOWIWO....', // 02
    '.....OOOWWWWWWWWOOO.....', // 03
    '.....OOWWWWWWWWWWWOO....', // 04
    '....OBWWWWWWWWWWWWWWO...', // 05
    '....OBWWWWWWWWWWWWWWO...', // 06
    '...OBWWWWWWWWWWWWWWWWO..', // 07
    '...OBWWWWWWWWWWWWWWWWOO.', // 08
    '...OBWWWWWWWWWWWWWWWWWWO', // 09
    '.OOOBWWWWWWWWWWWWWWWWWWO', // 10 (scarf tail flips UPWARD on run2!)
    'ORRRROBWWWWWWWWWWWWWWOO.', // 11
    'ODDRRRORRRRRRRRRRRRROO..', // 12
    '.OORRRDRRDRRDRRDRRDRRO..', // 13
    '....OORRRRRRRRRRRRRRO...', // 14
    '......OODDDDDDDDDDDOO...', // 15
    '......OBWWWWWWWWWWWWO...', // 16
    '......OBWWWWWWWWWWWWO...', // 17
    '......OBBWWWWWWWWWWWO...', // 18
    '.......OBBWWWWWWWWWOO...', // 19
    '........OOBBWWWWWWOO....', // 20
    '........OOWWO.OOWWOO....', // 21 (legs mid-stride)
    '........OWBWO.OWBWO.....', // 22
    '.........OWWO..OWWO.....', // 23
    '..........OO....OO......', // 24
    '........................', // 25
  ],
  jump: [
    '........................', // 00
    '.....OOO........OOO.....', // 01
    '....OWWWO.OOOO.OWWWO....', // 02
    '....OWIWOOWWWWOOWIWO....', // 03
    '.....OOOWWWWWWWWOOO.....', // 04
    '.....OOWWWWWWWWWWWOO....', // 05
    '....OBWWWWWWWWWWWWWWO...', // 06
    '....OBWWWWWWWWWWWWWWO...', // 07
    '...OBWWWWWWWWWWWWWWWWO..', // 08
    '.OOOBWWWWWWWWWWWWWWWWOO.', // 09 (scarf billowing high up-back!)
    'ORRRROBWWWWWWWWWWWWWWWWO', // 10
    'ODDRRROBWWWWWWWWWWWWWWWO', // 11
    '.OOORROWWWWWWWWWWWWWWOO.', // 12
    '..OOWWORRRRRRRRRRRROWWO.', // 13 (two cute round white arms raised!)
    '.OWWWWRDRRDRRDRRDRRWWWWO', // 14
    '.OWWWOORRRRRRRRRRRROWWO.', // 15
    '..OOO.OODDDDDDDDDDOOOO..', // 16
    '......OBWWWWWWWWWWWWO...', // 17
    '......OBBWWWWWWWWWWWO...', // 18
    '.......OBBWWWWWWWWWOO...', // 19
    '......OOWWO.....OOWWO...', // 20 (legs tucked up!)
    '......OWBWO.....OWBWO...', // 21
    '.......OOO.......OOO....', // 22
    '........................', // 23
    '........................', // 24
    '........................', // 25
  ],
  faces: {
    // 10×6 臉部疊圖層（大黑圓點眼帶 1px 白高光、突出小黑鼻頭、小微笑）
    normal: [
      '.WN....WN.',
      '.NN....NN.',
      '......NN..',
      '.....N..N.',
      '......NN..',
      '..........',
    ],
    laugh: [
      '.N.....N..',
      'N.N...N.N.',
      'P.....NN.P',
      '.....PPP..',
      '......P...',
      '..........',
    ],
    hurt: [
      'N.N...N.N.',
      '.N.....N..',
      'N.N...N.N.',
      '......NN..',
      '.....N..N.',
      '..........',
    ],
  },
  faceAnchor: {
    run1: { x: 10, y: 7 },
    run2: { x: 10, y: 6 },
    jump: { x: 10, y: 7 },
  },
};

/* ----------------------------------------------------------------------------
 * 4. 障礙物精靈（三種尺寸 S / M / L，碰撞盒統一 S:10×16, M:12×24, L:14×30）
 * --------------------------------------------------------------------------*/

// 仙人掌（倉鼠）：O 輪廓, M 主綠, D 深綠, L 亮綠, S 刺, F 粉花
export const CACTUS_SPRITES: ObstacleSpritesData = {
  // S: 12×17 小圓仙人掌帶刺與小粉花
  S: [
    '....OFFO....',
    '...OFFFFO...',
    '....OOOO....',
    '..OOMMMMO...',
    '.OLLMMLDMO..',
    'SOLMMMLDMOS.',
    '.OLMMMLDMO..',
    '.OLMMMLDMO..',
    'SOLMMMLDMOS.',
    '.OLMMMLDMO..',
    '.OLMMMLDMO..',
    'SOLMMMLDMOS.',
    '.OLMMMLDMO..',
    '..OLMMLDO...',
    '..OOMMMOO...',
    '...OOMOO....',
    '...OOOOO....',
  ],
  // M: 16×25 單臂仙人掌帶刺與小粉花
  M: [
    '.......OFFO.....',
    '......OFFFFO....',
    '......OOMMOO....',
    '.....OLMMLDMO...',
    '....SOLMMLDMOS..',
    '.....OLMMLDMO...',
    '.OOO.OLMMLDMO...',
    'OLMMO.OLMMLDMOS.',
    'OLMDMOLMMLDMO...',
    'OLMDMOLMMLDMO...',
    'OLMDMMLMMLDMOS..',
    '.OOMMMLMMLDMO...',
    '...OOMLMMLDMO...',
    '....SOLMMLDMO...',
    '.....OLMMLDMOS..',
    '.....OLMMLDMO...',
    '.....OLMMLDMO...',
    '....SOLMMLDMO...',
    '.....OLMMLDMOS..',
    '.....OLMMLDMO...',
    '.....OLMMLDMO...',
    '.....OLMMLDMO...',
    '.....OLMMLDMO...',
    '.....OOMMMDOO...',
    '.....OOOOOOOO...',
  ],
  // L: 18×32 雙臂高仙人掌帶刺與粉紅頂花
  L: [
    '.......OFFO.......',
    '......OFFFFO......',
    '......OOMMOO......',
    '.....OLMMMDMO.....',
    '....SOLMMMDMOS....',
    '.....OLMMMDMO.....',
    '.....OLMMMDMO..OOO',
    '.OOO.OLMMMDMO.OLMO',
    'OLMMO.OLMMMDMOLMDO',
    'OLMDMOLMMMDMOLMDMO',
    'OLMDMOLMMMDMOLMDMO',
    'OLMDMMLMMMDMMLMDO.',
    '.OOMMMLMMMDMMMOO..',
    '...OOMLMMMDMOO....',
    '....SOLMMMDMO.....',
    '.....OLMMMDMOS....',
    '.....OLMMMDMO.....',
    '.....OLMMMDMO.....',
    '....SOLMMMDMO.....',
    '.....OLMMMDMOS....',
    '.....OLMMMDMO.....',
    '.....OLMMMDMO.....',
    '....SOLMMMDMO.....',
    '.....OLMMMDMOS....',
    '.....OLMMMDMO.....',
    '.....OLMMMDMO.....',
    '.....OLMMMDMO.....',
    '....SOLMMMDMO.....',
    '.....OLMMMDMO.....',
    '.....OLMMMDMO.....',
    '.....OOMMMMOO.....',
    '.....OOOOOOOO.....',
  ],
};

// 竹子（熊貓）：O 輪廓, M 中綠, G 深中綠, D 深綠, L 亮綠
export const BAMBOO_SPRITES: ObstacleSpritesData = {
  // S: 12×18 單根短竹帶竹節與葉片
  S: [
    '......OO....',
    '.....OLLO...',
    '..OOOOLGO...',
    '.OLMGOOO....',
    '.OLMGOOLLOO.',
    '.ODDDOLMMGO.',
    '.OLMGOOOOO..',
    '.OLMGO......',
    '.OLMGO......',
    '.ODDDGO.....',
    '.OLMGO......',
    '.OLMGO......',
    '.OLMGO......',
    '.ODDDGO.....',
    '.OLMGO......',
    '.OLMGO......',
    '.OLMGO......',
    '.OOOOO......',
  ],
  // M: 16×26 兩根竹帶竹節與葉片
  M: [
    '..........OO....',
    '.........OLLO...',
    '......OOOOLGO...',
    '.....OLMGOOO....',
    '....OOLMGGOOLLOO',
    '.OOOLMGDGGOLLMGO',
    'OLLO.OLMGGOOOOO.',
    '.OOOOLMGGGO.....',
    '..OLMGODDGGO....',
    '..OLMGOOLMGGO...',
    '..ODDGOLMGGO....',
    '..OLMGOOLMGGO...',
    '..OLMGOOLMGGO...',
    '..OLMGODDGGO....',
    '..ODDGOLMGGO....',
    '..OLMGOOLMGGO...',
    '..OLMGOOLMGGO...',
    '..OLMGODDGGO....',
    '..ODDGOLMGGO....',
    '..OLMGOOLMGGO...',
    '..OLMGOOLMGGO...',
    '..OLMGODDGGO....',
    '..ODDGOLMGGO....',
    '..OLMGOOLMGGO...',
    '..OLMGOOLMGGO...',
    '..OOOO.OOOOOO...',
  ],
  // L: 18×32 三根高竹帶明顯竹節與葉片
  L: [
    '........OO........',
    '.......OLLO.......',
    '....OOOOLGO..OO...',
    '...OLMGOOO..OLLO..',
    '...OLMGOOOOOLGO...',
    '...ODDGOOLMGGOOO..',
    '.OOOLMGOLMGGGOLLO.',
    'OLLO.OLMGODDGGOOO.',
    '.OOOOLMGOLMGGO....',
    '..OLMGODDGOLMGGO..',
    '..OLMGOLMGOLMGGO..',
    '..ODDGOLMGODDGGO..',
    '..OLMGOLMGOLMGGO..',
    '..OLMGODDGOLMGGO..',
    '..OLMGOLMGOLMGGO..',
    '..ODDGOLMGODDGGO..',
    '..OLMGOLMGOLMGGO..',
    '..OLMGODDGOLMGGO..',
    '..OLMGOLMGOLMGGO..',
    '..ODDGOLMGODDGGO..',
    '..OLMGOLMGOLMGGO..',
    '..OLMGODDGOLMGGO..',
    '..OLMGOLMGOLMGGO..',
    '..ODDGOLMGODDGGO..',
    '..OLMGOLMGOLMGGO..',
    '..OLMGODDGOLMGGO..',
    '..OLMGOLMGOLMGGO..',
    '..ODDGOLMGODDGGO..',
    '..OLMGOLMGOLMGGO..',
    '..OLMGODDGOLMGGO..',
    '..OLMGOLMGOLMGGO..',
    '..OOOOOOOOOOOOOO..',
  ],
};

// 石柱（小白熊）：真正圓柱形石柱（左亮右暗、縱向凹槽紋、柱頭、柱基、裂痕與少量青苔）
// O 輪廓 #4A4640, B 本體 #C9C2B8, L 亮面 #E6E0D4, D 暗面 #8F887C, M 青苔 #6FB35A
export const PILLAR_SPRITES: ObstacleSpritesData = {
  // S: 14×18 斷裂短石柱（頂部不規則斷面，無柱頭，寬柱基與青苔）
  S: [
    '..............',
    '....OO........',
    '...OLLOO..OO..',
    '..OLLBMMOOLLO.',
    '..OLLBMBBDDO..',
    '..OLBLBDBDDO..',
    '..OLBLBDBDDO..',
    '..OLBLBDBDDO..',
    '..OLBLODBDDO..', // tiny crack
    '..OLBLBDBDDO..',
    '..OLBLBDBDDO..',
    '..OLBLBDBMMO..', // moss patch
    '..OLBLBDBDDO..',
    '..OLBLBDBDDO..',
    '.OOLLLLBBBDOO.', // stepped wider base
    '.OLLLBBBBDDDO.',
    'OLLLLBBBBDDDDO',
    'OOOOOOOOOOOOOO',
  ],
  // M: 16×26 標準圓柱石柱（略寬柱頭、縱向凹槽圓柱身、柱基、裂痕與青苔）
  M: [
    'OOOOOOOOOOOOOOOO', // capital top
    'OLLLLLBBBBBDDDDO',
    '.OLLLLBBBBDDDDO.',
    '..OOOOOOOOOOOO..',
    '...OLBLBDBDDO...', // fluted cylinder (lit left L, body B, grooves/shadow D)
    '...OLBLBDBDDO...',
    '...OLMMBDBDDO...', // tiny moss
    '...OLBLBDBDDO...',
    '...OLBLBDBDDO...',
    '...OLBLBDBDDO...',
    '...OLBLODBDDO...', // subtle crack
    '...OLBLBDBDDO...',
    '...OLBLBDBDDO...',
    '...OLBLBDBDDO...',
    '...OLBLBDBDDO...',
    '...OLBLBDBDDO...',
    '...OLBLBDMDOO...',
    '...OLBLBDBDDO...',
    '...OLBLBDBDDO...',
    '...OLBLBDBDDO...',
    '...OLBLBDBDDO...',
    '...OLBLBDBDDO...',
    '..OOLLBBBBDOO...', // wider base
    '.OLLLLBBBBDDDDO.',
    'OLLLLLBBBBBDDDDO',
    'OOOOOOOOOOOOOOOO',
  ],
  // L: 18×32 高大圓柱石柱（明顯階梯柱頭與柱基、深縱槽、裂痕與青苔）
  L: [
    'OOOOOOOOOOOOOOOOOO', // prominent stepped capital
    'OLLLLLLBBBBBBDDDDO',
    'OLLLLLBBBBBBDDDDDO',
    '.OLLLLBBBBBBDDDDO.',
    '..OOOOOOOOOOOOOO..',
    '...OLBLBMBDBDDDO..', // fluted cylindrical shaft
    '...OLBLBMBDBDDDO..',
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBDDDDO..',
    '...OLBLBODDDDDDO..', // crack
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBDDDDO..',
    '...OLMMBBDBDDDDO..', // moss
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBODDDO..', // crack
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBMMDDO..', // moss near base
    '...OLBLBBDBDDDDO..',
    '...OLBLBBDBDDDDO..',
    '..OOLLLBBBBBDDDOO.', // prominent stepped base
    '.OLLLLLBBBBBBDDDDO',
    'OLLLLLLBBBBBBDDDDO',
    'OLLLLLLBBBBBBDDDDO',
    'OOOOOOOOOOOOOOOOOO',
  ],
};

/* ----------------------------------------------------------------------------
 * 5. 得分物精靈（外框不超過 14×16，碰撞盒統一 14×14）
 * --------------------------------------------------------------------------*/

// 葵花子（倉鼠，10×14 水滴形黑白條紋）：O 輪廓 #1B1B1B, K 黑 #2B2B2B, W 白 #F5F0DC
export const SUNFLOWER_SEED_SPRITE: SpriteMatrix = [
  '....OO....',
  '...OKKO...',
  '...OKWO...',
  '..OKWWKO..',
  '..OKWWKO..',
  '.OKWKKWKO.',
  '.OKWKKWKO.',
  '.OKWKKWKO.',
  '.OKWKKWKO.',
  '.OKWKKWKO.',
  '..OKWWKO..',
  '..OKKKKO..',
  '...OKKO...',
  '....OO....',
];

// 竹筍（熊貓，12×14 圓錐形層層筍殼與淡綠尖端）
// O 輪廓 #5A4222, T 尖端 #B5D98A, S 殼 #E8D3A0, D 暗部 #C9A56A, V 紋路 #8A6A3A
export const BAMBOO_SHOOT_SPRITE: SpriteMatrix = [
  '.....OO.....',
  '....OTTO....',
  '....OTTO....',
  '...OOTTOO...',
  '...OSTTSO...',
  '..OSVVVDSO..',
  '..OSSSSDDO..',
  '.OSVVSSVDDO.',
  '.OSSSSSSDDO.',
  '.OSVSSSSVDO.',
  'OSSSSSSSSSDO',
  'OSVVSSSSVVDO',
  '.OSSSSSDDDO.',
  '..OOOOOOOO..',
];

// 檸檬塔（小白熊，14×13 側上方視角，波浪塔皮、檸檬黃內餡、白色高光、檸檬片與綠薄荷葉）
// O 輪廓 #8A5A2B, C 塔皮 #D9A15B, D 塔皮暗部 #B07A3A, F 檸檬餡 #FFE04A, H 高光 #FFF3A0,
// W 純白高光 #FFFFFF, L 檸檬片 #FFD84A, M 薄荷葉 #5FBF5A, G 薄荷暗 #3D8F3A
export const LEMON_TART_SPRITE: SpriteMatrix = [
  '......OO......', // mint leaf + lemon slice top
  '.....OMMO.OO..',
  '....OMGMOOLLO.',
  '..OOOOOOOOLLLO',
  '.OCFFHWWFFLLCO', // bright lemon curd + white highlight + lemon slice
  'OCFFHFFFFFFFCO',
  'OCFFFFFFFFFFCO',
  'OOCFFFFFFFFCOO', // scalloped golden crust edge
  'OCDCCCDCCCDCCO',
  'ODCCDDCCDDCCDO',
  '.ODCDDDCDDDDO.',
  '..ODDDDDDDDO..',
  '...OOOOOOOO...',
];

/* ----------------------------------------------------------------------------
 * 6. 背景像素物件（太陽、三種雲朵、小樹、灌木）
 * --------------------------------------------------------------------------*/

// 像素太陽（16×16）：Y #FFD84A, H #FFF3A0, O #F4A922
export const SUN_SPRITE: SpriteMatrix = [
  '.......Y........',
  '.......Y........',
  '..Y.........Y...',
  '...Y..OOOO.Y....',
  '.....OHHHYO.....',
  '....OHHYYYYO....',
  '....OHYYYYYO....',
  'YY..OYYYYYYO..YY',
  '....OYYYYYYO....',
  '....OYYYYYYO....',
  '.....OYYYYO.....',
  '...Y..OOOO.Y....',
  '..Y.........Y...',
  '.......Y........',
  '.......Y........',
  '................',
];

// 三種大小像素雲朵：W #FFFFFF, S #DDEFFB
export const CLOUD_SPRITES: readonly SpriteMatrix[] = [
  // Small (18×9)
  [
    '......WWWW........',
    '....WWWWWWWW......',
    '...WWWWWWWWWW.....',
    '..WWWWWWWWWWWWWW..',
    '.WWWWWWWWWWWWWWWW.',
    'WWWWWWWWWWWWWWWWWW',
    'SWWWWWWWWWWWWWWWWS',
    '.SSSSSSSSSSSSSSSS.',
    '..................',
  ],
  // Medium (26×11)
  [
    '.........WWWWWW...........',
    '.......WWWWWWWWWW.........',
    '.....WWWWWWWWWWWWWW.......',
    '....WWWWWWWWWWWWWWWWWW....',
    '..WWWWWWWWWWWWWWWWWWWWWW..',
    '.WWWWWWWWWWWWWWWWWWWWWWWW.',
    'WWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWW',
    'SWWWWWWWWWWWWWWWWWWWWWWWWS',
    '.SSSSSSSSSSSSSSSSSSSSSSSS.',
    '..........................',
  ],
  // Large (34×13)
  [
    '.............WWWWWWW..............',
    '...........WWWWWWWWWWW............',
    '.....WWWWW.WWWWWWWWWWWWW..........',
    '...WWWWWWWWWWWWWWWWWWWWWWW........',
    '..WWWWWWWWWWWWWWWWWWWWWWWWWW......',
    '.WWWWWWWWWWWWWWWWWWWWWWWWWWWWW....',
    '.WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW..',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'SWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWS',
    '.SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS.',
    '..................................',
  ],
];

// 中景灌木與小樹（#5DB85A 為主，搭配高光與樹幹）
// M #5DB85A, H #7ED473, D #469648, T #8A5A2B
export const BUSH_SPRITE: SpriteMatrix = [
  '.....HHHH.....',
  '...HHMMMMMM...',
  '..HMMMMMMMMM..',
  '.HMMMMMMMMMMD.',
  'HMMMMMMMMMMMMD',
  'MMMMMMMMMMMMMD',
  'DDDDDDDDDDDDDD',
];

export const TREE_SPRITE: SpriteMatrix = [
  '.....HHHH.....',
  '...HHMMMMMM...',
  '..HMMMMMMMMM..',
  '.HMMMMMMMMMMD.',
  '.HMMMMMMMMMMD.',
  'HMMMMMMMMMMMMD',
  'HMMMMMMMMMMMMD',
  '.MMMMMMMMMMMD.',
  '..DDDDDDDDDD..',
  '.....TTTT.....',
  '.....TTTT.....',
  '.....TTTT.....',
  '.....TTTT.....',
];

/* ----------------------------------------------------------------------------
 * 7. 自訂 5×7 像素字型（用於 Canvas 左上角計分 HI 00000 00000 與 +10 飄字）
 * --------------------------------------------------------------------------*/
export const PIXEL_FONT_5X7: Record<string, SpriteMatrix> = {
  '0': [
    '.###.',
    '#...#',
    '#..##',
    '#.#.#',
    '##..#',
    '#...#',
    '.###.',
  ],
  '1': [
    '..#..',
    '.##..',
    '..#..',
    '..#..',
    '..#..',
    '..#..',
    '.###.',
  ],
  '2': [
    '.###.',
    '#...#',
    '....#',
    '..##.',
    '.#...',
    '#....',
    '#####',
  ],
  '3': [
    '.###.',
    '#...#',
    '....#',
    '..##.',
    '....#',
    '#...#',
    '.###.',
  ],
  '4': [
    '...#.',
    '..##.',
    '.#.#.',
    '#..#.',
    '#####',
    '...#.',
    '...#.',
  ],
  '5': [
    '#####',
    '#....',
    '####.',
    '....#',
    '....#',
    '#...#',
    '.###.',
  ],
  '6': [
    '.###.',
    '#....',
    '####.',
    '#...#',
    '#...#',
    '#...#',
    '.###.',
  ],
  '7': [
    '#####',
    '....#',
    '...#.',
    '..#..',
    '.#...',
    '.#...',
    '.#...',
  ],
  '8': [
    '.###.',
    '#...#',
    '#...#',
    '.###.',
    '#...#',
    '#...#',
    '.###.',
  ],
  '9': [
    '.###.',
    '#...#',
    '#...#',
    '.####',
    '....#',
    '...#.',
    '.##..',
  ],
  H: [
    '#...#',
    '#...#',
    '#...#',
    '#####',
    '#...#',
    '#...#',
    '#...#',
  ],
  I: [
    '.###.',
    '..#..',
    '..#..',
    '..#..',
    '..#..',
    '..#..',
    '.###.',
  ],
  '+': [
    '.....',
    '..#..',
    '..#..',
    '#####',
    '..#..',
    '..#..',
    '.....',
  ],
  ' ': [
    '.....',
    '.....',
    '.....',
    '.....',
    '.....',
    '.....',
    '.....',
  ],
};
