/**
 * The landscapes. Each one is a stack of flat layers on a 1920×1080 stage, from the farthest to the
 * nearest, with silhouettes (trees, houses…) standing on the ridge of a layer.
 *
 * To add a landscape: add an entry below, its name in src/i18n.ts, and you're done — it joins the
 * daily rotation automatically. Shapes are defined in src/scenes/shapes.ts.
 */

import type { SceneColors } from '../sky/palette.ts';
import type { ShapeName } from './shapes.ts';

export const SCENE_IDS = [
  'desert',
  'mountains',
  'beach',
  'country',
  'lake',
  'plains',
  'christmas',
] as const;
export type SceneId = (typeof SCENE_IDS)[number];

/** Landscapes that only show up in the daily rotation during the festive season. */
export const SEASONAL_SCENES: readonly SceneId[] = ['christmas'];

export const isSceneId = (value: string): value is SceneId =>
  (SCENE_IDS as readonly string[]).includes(value);

/** 1 = farthest layer … 4 = nearest layer. */
export type LayerNumber = 1 | 2 | 3 | 4;

export type SceneElement =
  /** A filled layer. Its colour follows the sky (see `layerColor`). */
  | { kind: 'layer'; layer: LayerNumber; d: string }
  /**
   * Silhouettes standing on a layer, coloured as a darker shade of layer `layer`.
   * `on: 'next'`: standing behind the next layer (their foot is hidden by it).
   * `on: 'prev'`: standing on top of the previous layer.
   */
  | {
      kind: 'silhouettes';
      layer: LayerNumber;
      on: 'next' | 'prev';
      items: readonly [ShapeName, number, number][];
    }
  /** Snow caps on the farthest layer. */
  | { kind: 'snow'; paths: readonly string[] }
  /** Reflection of the sun or the moon on water, between two heights. */
  | { kind: 'shimmer'; y0: number; y1: number }
  /** A thin line of foam where the sea meets the sand. */
  | { kind: 'foam'; d: string };

export interface Scene {
  colors: SceneColors;
  elements: readonly SceneElement[];
  /** Falling snow in front of the landscape. */
  snowfall?: boolean;
}

export const SCENES: Record<SceneId, Scene> = {
  desert: {
    colors: {
      day: ['#e3c59d', '#d0a77a', '#b6895c', '#8b6443'],
      night: ['#6c4f7f', '#523e6e', '#3c2f5c', '#231b3f'],
    },
    elements: [
      {
        kind: 'layer',
        layer: 1,
        d: 'M0 642 C200 604 380 592 560 612 C760 636 900 604 1100 592 C1320 580 1500 620 1700 606 C1800 600 1870 604 1920 610 L1920 1080 L0 1080 Z',
      },
      { kind: 'silhouettes', layer: 1, on: 'next', items: [['cactus', 430, 1]] },
      {
        kind: 'layer',
        layer: 2,
        d: 'M0 702 C180 670 360 652 540 668 C720 686 880 712 1080 692 C1280 670 1440 642 1640 660 C1760 672 1860 680 1920 676 L1920 1080 L0 1080 Z',
      },
      { kind: 'silhouettes', layer: 2, on: 'next', items: [['cactus', 1440, 0.75]] },
      {
        kind: 'layer',
        layer: 3,
        d: 'M0 764 C220 738 420 728 640 746 C860 764 1040 772 1260 752 C1480 732 1680 730 1920 746 L1920 1080 L0 1080 Z',
      },
      {
        kind: 'layer',
        layer: 4,
        d: 'M0 828 C300 806 600 800 900 814 C1200 828 1500 826 1920 808 L1920 1080 L0 1080 Z',
      },
    ],
  },

  mountains: {
    colors: {
      day: ['#a9c1da', '#7d9dbf', '#5e8270', '#3d5e44'],
      night: ['#5c5a8c', '#44427a', '#2f2e5e', '#1c1b3c'],
    },
    elements: [
      {
        kind: 'layer',
        layer: 1,
        d: 'M0 600 L120 545 L210 585 L330 470 L420 545 L520 515 L640 585 L760 530 L860 500 L960 540 L1060 515 L1180 570 L1300 510 L1420 420 L1520 505 L1640 470 L1760 555 L1860 515 L1920 545 L1920 1080 L0 1080 Z',
      },
      {
        kind: 'snow',
        paths: [
          'M296 502 L330 470 L364 505 L348 498 L336 510 L322 496 L310 508 Z',
          'M1378 458 L1420 420 L1462 460 L1446 452 L1432 466 L1416 450 L1398 464 Z',
        ],
      },
      {
        kind: 'layer',
        layer: 2,
        d: 'M0 665 L160 585 L280 645 L420 565 L560 665 L700 615 L820 675 L980 585 L1120 665 L1260 625 L1400 685 L1560 595 L1700 665 L1820 625 L1920 655 L1920 1080 L0 1080 Z',
      },
      {
        kind: 'silhouettes',
        layer: 2,
        on: 'next',
        items: [
          ['pine', 240, 1],
          ['pine', 266, 0.8],
          ['pine', 290, 1.1],
          ['pine', 318, 0.9],
          ['pine', 345, 0.75],
          ['pine', 1560, 1],
          ['pine', 1588, 0.8],
          ['pine', 1614, 1.15],
          ['pine', 1642, 0.85],
        ],
      },
      {
        kind: 'layer',
        layer: 3,
        d: 'M0 722 C200 684 320 702 480 692 C640 682 760 722 960 714 C1160 706 1300 672 1500 692 C1680 710 1800 702 1920 692 L1920 1080 L0 1080 Z',
      },
      {
        kind: 'layer',
        layer: 4,
        d: 'M0 814 C320 798 640 792 960 806 C1280 820 1600 814 1920 800 L1920 1080 L0 1080 Z',
      },
    ],
  },

  beach: {
    colors: {
      day: ['#8fa9bf', '#3f8fc0', '#ead6b0', '#d4b98e'],
      night: ['#4a4a78', '#2b3a6c', '#5c4c6c', '#3a2e4e'],
    },
    elements: [
      {
        kind: 'layer',
        layer: 1,
        d: 'M1150 652 C1240 612 1320 598 1420 606 C1520 614 1610 638 1720 652 Z',
      },
      {
        kind: 'layer',
        layer: 1,
        d: 'M0 652 L0 628 C70 618 150 622 220 636 C260 644 290 650 310 652 Z',
      },
      { kind: 'layer', layer: 2, d: 'M0 650 L1920 650 L1920 1080 L0 1080 Z' },
      { kind: 'shimmer', y0: 660, y1: 776 },
      { kind: 'foam', d: 'M0 791 C400 771 800 761 1200 773 C1500 783 1750 791 1920 785' },
      {
        kind: 'layer',
        layer: 3,
        d: 'M0 798 C400 778 800 768 1200 780 C1500 790 1750 798 1920 792 L1920 1080 L0 1080 Z',
      },
      { kind: 'silhouettes', layer: 3, on: 'prev', items: [['palm', 1700, 1]] },
      { kind: 'layer', layer: 4, d: 'M0 938 C500 912 1000 918 1920 902 L1920 1080 L0 1080 Z' },
    ],
  },

  country: {
    colors: {
      day: ['#b9c7a3', '#93ad72', '#6f9150', '#4f6e3a'],
      night: ['#565a86', '#41466f', '#2f3558', '#1b2038'],
    },
    elements: [
      {
        kind: 'layer',
        layer: 1,
        d: 'M0 640 C240 600 420 590 640 612 C860 634 1020 600 1240 596 C1460 592 1640 624 1920 606 L1920 1080 L0 1080 Z',
      },
      {
        kind: 'silhouettes',
        layer: 2,
        on: 'next',
        items: [
          ['cypress', 1180, 0.8],
          ['cypress', 1214, 0.95],
          ['cypress', 1246, 0.75],
          ['cypress', 1280, 1],
          ['cypress', 1312, 0.85],
        ],
      },
      {
        kind: 'layer',
        layer: 2,
        d: 'M0 700 C260 650 480 640 700 670 C900 698 1060 690 1260 660 C1460 630 1680 640 1920 668 L1920 1080 L0 1080 Z',
      },
      {
        kind: 'silhouettes',
        layer: 3,
        on: 'next',
        items: [
          ['cypress', 250, 1.2],
          ['cypress', 292, 1.45],
          ['cypress', 330, 1.1],
        ],
      },
      {
        kind: 'layer',
        layer: 3,
        d: 'M0 770 C300 730 560 724 820 744 C1080 764 1300 772 1560 752 C1720 740 1840 738 1920 742 L1920 1080 L0 1080 Z',
      },
      {
        kind: 'layer',
        layer: 4,
        d: 'M0 840 C320 818 640 812 960 826 C1280 840 1600 836 1920 820 L1920 1080 L0 1080 Z',
      },
    ],
  },

  lake: {
    colors: {
      day: ['#9fb6cf', '#5a7c66', '#6f9ec4', '#3e5a40'],
      night: ['#4e5080', '#2b3350', '#2a3866', '#161c30'],
    },
    elements: [
      {
        kind: 'layer',
        layer: 1,
        d: 'M0 640 C120 590 200 560 300 580 C380 596 420 540 520 520 C620 500 680 560 760 590 C860 626 940 580 1060 566 C1180 552 1260 590 1360 600 C1460 610 1540 560 1660 548 C1780 536 1860 590 1920 610 L1920 712 L0 712 Z',
      },
      {
        kind: 'layer',
        layer: 2,
        d: 'M0 700 C160 664 300 654 460 674 C620 694 760 682 920 668 C1080 654 1240 662 1400 680 C1560 698 1760 678 1920 670 L1920 712 L0 712 Z',
      },
      {
        kind: 'silhouettes',
        layer: 2,
        on: 'prev',
        items: [
          ['pine', 120, 0.7],
          ['pine', 146, 0.9],
          ['pine', 170, 0.65],
          ['pine', 1720, 0.8],
          ['pine', 1746, 0.95],
          ['pine', 1772, 0.7],
          ['pine', 1798, 0.85],
        ],
      },
      { kind: 'layer', layer: 3, d: 'M0 708 L1920 708 L1920 1080 L0 1080 Z' },
      { kind: 'shimmer', y0: 716, y1: 788 },
      {
        kind: 'layer',
        layer: 4,
        d: 'M0 806 C400 790 800 784 1200 796 C1500 806 1750 808 1920 800 L1920 1080 L0 1080 Z',
      },
    ],
  },

  plains: {
    colors: {
      day: ['#d6ae86', '#c2a368', '#a8894f', '#7d6438'],
      night: ['#6a4f78', '#4d3f68', '#3a3058', '#211a38'],
    },
    elements: [
      {
        kind: 'layer',
        layer: 1,
        d: 'M0 622 L140 620 L168 562 L328 558 L354 620 L700 624 L756 604 L1040 600 L1088 624 L1400 618 L1428 542 L1562 538 L1598 602 L1660 612 L1920 608 L1920 1080 L0 1080 Z',
      },
      {
        kind: 'layer',
        layer: 2,
        d: 'M0 690 C300 668 600 660 900 676 C1200 692 1500 680 1920 670 L1920 1080 L0 1080 Z',
      },
      {
        kind: 'silhouettes',
        layer: 2,
        on: 'prev',
        items: [
          ['tipi', 300, 0.55],
          ['tipi', 372, 0.45],
        ],
      },
      {
        kind: 'layer',
        layer: 3,
        d: 'M0 762 C300 744 600 738 900 750 C1200 762 1500 758 1920 744 L1920 1080 L0 1080 Z',
      },
      {
        kind: 'silhouettes',
        layer: 3,
        on: 'prev',
        items: [
          ['tipi', 1650, 1],
          ['tipi', 1785, 0.8],
          ['fire', 1535, 1],
        ],
      },
      {
        kind: 'layer',
        layer: 4,
        d: 'M0 862 C320 842 640 836 960 850 C1280 864 1600 860 1920 846 L1920 1080 L0 1080 Z',
      },
    ],
  },

  christmas: {
    colors: {
      day: ['#dfe8f2', '#ccd9e8', '#e9eff6', '#d7e1ec'],
      night: ['#4f5886', '#3c4573', '#56609a', '#3b4474'],
    },
    snowfall: true,
    elements: [
      {
        kind: 'layer',
        layer: 1,
        d: 'M0 610 C160 560 260 540 380 560 C470 575 520 520 640 505 C760 492 820 560 940 584 C1060 604 1160 540 1300 530 C1440 520 1520 570 1640 575 C1760 580 1860 560 1920 570 L1920 1080 L0 1080 Z',
      },
      {
        kind: 'silhouettes',
        layer: 2,
        on: 'next',
        items: [
          ['pine', 170, 0.7],
          ['pine', 196, 0.9],
          ['pine', 222, 0.6],
          ['pine', 1300, 0.75],
          ['pine', 1326, 0.95],
          ['pine', 1352, 0.7],
          ['pine', 1378, 0.85],
        ],
      },
      {
        kind: 'layer',
        layer: 2,
        d: 'M0 700 C240 660 460 650 700 672 C920 692 1100 690 1320 668 C1540 646 1740 650 1920 664 L1920 1080 L0 1080 Z',
      },
      {
        kind: 'silhouettes',
        layer: 2,
        on: 'prev',
        items: [
          ['house', 300, 0.85],
          ['house', 405, 0.7],
          ['house', 1520, 0.75],
        ],
      },
      {
        kind: 'layer',
        layer: 3,
        d: 'M0 768 C300 746 600 740 900 752 C1200 764 1500 760 1920 748 L1920 1080 L0 1080 Z',
      },
      { kind: 'silhouettes', layer: 3, on: 'prev', items: [['christmasTree', 1690, 1]] },
      {
        kind: 'layer',
        layer: 4,
        d: 'M0 862 C320 842 640 836 960 850 C1280 864 1600 860 1920 846 L1920 1080 L0 1080 Z',
      },
    ],
  },
};
