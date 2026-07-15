// pixelart.js - all the hand-crafted pixel art for letter garden
// each sprite is defined as a 2D array where each cell is a hex color or null (transparent)
// rendered to offscreen canvases at init for fast blitting during gameplay

const PixelArt = (() => {
    // -- color palette: earthy, muted, peaceful --
    const C = {
        // greens
        darkGreen: '#2d5a27',
        green: '#4a8c3f',
        lightGreen: '#7bc058',
        paleGreen: '#a8d977',
        mintGreen: '#c4e8a0',
        // browns
        darkBrown: '#3d2b1f',
        brown: '#6b4c3b',
        lightBrown: '#9c7a5a',
        tan: '#c4a882',
        // earth
        soil: '#4a3728',
        dirt: '#6b5040',
        sand: '#e8d5a8',
        lightSand: '#f2e8c9',
        // water
        deepWater: '#1a3a5c',
        water: '#2d6a8f',
        lightWater: '#5aaed4',
        foam: '#c4e4f0',
        // sky
        daySky: '#87CEEB',
        duskSky: '#d4766a',
        nightSky: '#1a1a2e',
        // stone
        darkStone: '#4a4a4a',
        stone: '#7a7a7a',
        lightStone: '#a8a8a8',
        // flowers - each type gets its own colors
        red: '#d94040',
        darkRed: '#8c2020',
        pink: '#e88ca0',
        darkPink: '#c05a7a',
        purple: '#8a5cb0',
        darkPurple: '#5a3078',
        blue: '#5a8ad4',
        darkBlue: '#3a5a8c',
        yellow: '#e8d44a',
        darkYellow: '#b8a030',
        orange: '#e89040',
        darkOrange: '#b86820',
        white: '#f4f0e8',
        cream: '#e8dcc8',
        lavender: '#b8a0d8',
        // character
        skin: '#f0c8a0',
        hair: '#5a3a20',
        shirt: '#5a8a5a',
        pants: '#4a5a7a',
    };

    // -- 8 flower types, each with growth stages --
    // growth stages: sprout (0), small plant (1), bud (2), full bloom (3)
    // pixel art for each is an 8x8 grid (or 12x12 for bloom), hand-placed colors

    const flowers = {
        // -- rose: classic red, layered petals --
        rose: {
            name: 'Rose',
            seedColor: C.red,
            stages: [
                // sprout - tiny green nub
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.lightGreen, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                ],
                // small plant - stem with leaves
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.lightGreen, null, null, null, null],
                    [null, null, C.green, C.green, null, null, null, null],
                    [null, null, null, C.green, C.green, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                // bud - closed flower head
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.darkRed, null, null, null, null],
                    [null, null, C.darkRed, C.red, C.darkRed, null, null, null],
                    [null, null, null, C.darkRed, null, null, null, null],
                    [null, null, C.green, C.green, null, null, null, null],
                    [null, null, null, C.green, C.green, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                // full bloom - open rose
                [
                    [null, null, C.darkRed, C.red, C.red, null, null, null],
                    [null, C.darkRed, C.red, C.red, C.red, C.darkRed, null, null],
                    [null, C.red, C.red, C.darkRed, C.red, C.red, null, null],
                    [null, C.darkRed, C.red, C.red, C.red, C.darkRed, null, null],
                    [null, null, C.darkRed, C.red, C.darkRed, null, null, null],
                    [null, null, C.green, C.green, C.green, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
            ]
        },

        // -- sunflower: big yellow head, brown center --
        sunflower: {
            name: 'Sunflower',
            seedColor: C.yellow,
            stages: [
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.paleGreen, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.paleGreen, null, null, null, null],
                    [null, null, null, C.green, C.lightGreen, null, null, null],
                    [null, null, C.lightGreen, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                [
                    [null, null, null, C.darkYellow, null, null, null, null],
                    [null, null, C.darkYellow, C.brown, C.darkYellow, null, null, null],
                    [null, null, null, C.darkYellow, null, null, null, null],
                    [null, null, null, C.green, C.lightGreen, null, null, null],
                    [null, null, C.lightGreen, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                // pixel art for the sunflower - 8x8 grid, hand-placed colors
                [
                    [null, C.yellow, C.yellow, C.darkYellow, C.yellow, C.yellow, null, null],
                    [C.yellow, C.yellow, C.brown, C.darkBrown, C.brown, C.yellow, C.yellow, null],
                    [C.yellow, C.brown, C.darkBrown, C.darkBrown, C.darkBrown, C.brown, C.yellow, null],
                    [C.darkYellow, C.brown, C.darkBrown, C.brown, C.darkBrown, C.brown, C.darkYellow, null],
                    [C.yellow, C.yellow, C.brown, C.darkBrown, C.brown, C.yellow, C.yellow, null],
                    [null, C.yellow, C.green, C.green, C.green, C.yellow, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
            ]
        },

        // -- tulip: elegant, cup-shaped petals --
        tulip: {
            name: 'Tulip',
            seedColor: C.pink,
            stages: [
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.mintGreen, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                ],
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.paleGreen, null, null, null, null],
                    [null, null, null, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.darkPink, null, null, null, null],
                    [null, null, C.darkPink, C.pink, C.darkPink, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                // pixel art for the tulip - 8x8 grid, cup shape
                [
                    [null, null, C.darkPink, C.pink, C.pink, C.darkPink, null, null],
                    [null, C.darkPink, C.pink, C.pink, C.pink, C.pink, C.darkPink, null],
                    [null, C.pink, C.pink, C.white, C.pink, C.pink, C.pink, null],
                    [null, null, C.darkPink, C.pink, C.pink, C.darkPink, null, null],
                    [null, null, null, C.green, C.green, null, null, null],
                    [null, null, C.lightGreen, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
            ]
        },

        // -- lavender: purple spikes --
        lavender: {
            name: 'Lavender',
            seedColor: C.lavender,
            stages: [
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.paleGreen, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                ],
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.lightGreen, null, null, null, null],
                    [null, null, C.lightGreen, C.green, null, null, null, null],
                    [null, null, null, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                [
                    [null, null, null, C.darkPurple, null, null, null, null],
                    [null, null, C.darkPurple, C.purple, C.darkPurple, null, null, null],
                    [null, null, null, C.darkPurple, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, C.lightGreen, C.green, null, null, null, null],
                    [null, null, null, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                // pixel art for the lavender - tall spike of purple dots
                [
                    [null, null, null, C.purple, null, null, null, null],
                    [null, null, C.lavender, C.purple, C.lavender, null, null, null],
                    [null, null, C.purple, C.darkPurple, C.purple, null, null, null],
                    [null, null, C.lavender, C.purple, C.lavender, null, null, null],
                    [null, null, C.purple, C.darkPurple, C.purple, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
            ]
        },

        // -- daisy: white petals, yellow center --
        daisy: {
            name: 'Daisy',
            seedColor: C.white,
            stages: [
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.lightGreen, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                ],
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.paleGreen, null, null, null, null],
                    [null, null, C.lightGreen, C.green, null, null, null, null],
                    [null, null, null, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.cream, null, null, null, null],
                    [null, null, C.cream, C.darkYellow, C.cream, null, null, null],
                    [null, null, null, C.cream, null, null, null, null],
                    [null, null, null, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                // pixel art for the daisy - 8x8 grid, simple star shape
                [
                    [null, null, null, C.white, null, null, null, null],
                    [null, null, C.white, C.cream, C.white, null, null, null],
                    [null, C.white, C.cream, C.yellow, C.cream, C.white, null, null],
                    [null, null, C.white, C.cream, C.white, null, null, null],
                    [null, null, null, C.white, null, null, null, null],
                    [null, null, C.lightGreen, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
            ]
        },

        // -- bluebell: drooping blue bells --
        bluebell: {
            name: 'Bluebell',
            seedColor: C.blue,
            stages: [
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.mintGreen, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                ],
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.lightGreen, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, C.lightGreen, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, C.darkBlue, null, null, null],
                    [null, null, null, C.green, C.blue, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, C.lightGreen, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                // pixel art for the bluebell - drooping bell shapes
                [
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, C.green, C.green, C.green, null, null, null],
                    [null, C.darkBlue, null, C.green, null, C.darkBlue, null, null],
                    [C.darkBlue, C.blue, C.darkBlue, C.green, C.darkBlue, C.blue, C.darkBlue, null],
                    [null, C.blue, C.lightWater, null, C.blue, C.lightWater, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
            ]
        },

        // -- marigold: fiery orange-yellow --
        marigold: {
            name: 'Marigold',
            seedColor: C.orange,
            stages: [
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.paleGreen, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                ],
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.paleGreen, null, null, null, null],
                    [null, null, C.green, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, C.darkOrange, C.orange, C.darkOrange, null, null, null],
                    [null, null, null, C.darkOrange, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, C.green, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                // pixel art for the marigold - 8x8 grid, puffy round flower
                [
                    [null, null, C.orange, C.yellow, C.orange, null, null, null],
                    [null, C.orange, C.yellow, C.orange, C.yellow, C.orange, null, null],
                    [C.darkOrange, C.orange, C.darkOrange, C.orange, C.darkOrange, C.orange, C.darkOrange, null],
                    [null, C.orange, C.yellow, C.orange, C.yellow, C.orange, null, null],
                    [null, null, C.darkOrange, C.orange, C.darkOrange, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
            ]
        },

        // -- forget-me-not: tiny blue cluster --
        forgetmenot: {
            name: 'Forget-me-not',
            seedColor: C.lightWater,
            stages: [
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.mintGreen, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                ],
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null],
                    [null, null, null, C.lightGreen, null, null, null, null],
                    [null, null, C.lightGreen, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                [
                    [null, null, null, null, null, null, null, null],
                    [null, null, C.lightWater, null, C.lightWater, null, null, null],
                    [null, null, null, C.lightWater, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, C.lightGreen, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
                // pixel art for forget-me-not - cluster of tiny blue flowers
                [
                    [null, C.lightWater, null, C.blue, null, C.lightWater, null, null],
                    [C.lightWater, C.white, C.lightWater, C.white, C.blue, C.white, C.lightWater, null],
                    [null, C.lightWater, null, C.lightWater, null, C.blue, null, null],
                    [null, null, C.lightWater, C.white, C.lightWater, null, null, null],
                    [null, null, null, C.lightWater, null, null, null, null],
                    [null, null, C.lightGreen, C.green, C.lightGreen, null, null, null],
                    [null, null, null, C.green, null, null, null, null],
                    [null, null, null, C.darkGreen, null, null, null, null],
                ],
            ]
        },
    };

    // -- character sprite (8x12 simplified pixel person) --
    const character = {
        idle: [
            [null, null, C.hair, C.hair, C.hair, null, null, null],
            [null, C.hair, C.hair, C.hair, C.hair, C.hair, null, null],
            [null, C.hair, C.skin, C.skin, C.skin, C.hair, null, null],
            [null, null, C.skin, C.skin, C.skin, null, null, null],
            [null, null, null, C.skin, null, null, null, null],
            [null, null, C.shirt, C.shirt, C.shirt, null, null, null],
            [null, C.shirt, C.shirt, C.shirt, C.shirt, C.shirt, null, null],
            [null, C.shirt, C.shirt, C.shirt, C.shirt, C.shirt, null, null],
            [null, null, C.shirt, C.shirt, C.shirt, null, null, null],
            [null, null, C.pants, null, C.pants, null, null, null],
            [null, null, C.pants, null, C.pants, null, null, null],
            [null, C.darkBrown, C.darkBrown, null, C.darkBrown, C.darkBrown, null, null],
        ],
        // walking frame (slight leg shift)
        walk: [
            [null, null, C.hair, C.hair, C.hair, null, null, null],
            [null, C.hair, C.hair, C.hair, C.hair, C.hair, null, null],
            [null, C.hair, C.skin, C.skin, C.skin, C.hair, null, null],
            [null, null, C.skin, C.skin, C.skin, null, null, null],
            [null, null, null, C.skin, null, null, null, null],
            [null, null, C.shirt, C.shirt, C.shirt, null, null, null],
            [null, C.shirt, C.shirt, C.shirt, C.shirt, C.shirt, null, null],
            [null, C.shirt, C.shirt, C.shirt, C.shirt, C.shirt, null, null],
            [null, null, C.shirt, C.shirt, C.shirt, null, null, null],
            [null, C.pants, null, null, null, C.pants, null, null],
            [null, C.pants, null, null, null, C.pants, null, null],
            [C.darkBrown, C.darkBrown, null, null, null, C.darkBrown, C.darkBrown, null],
        ],
    };

    // -- seed item sprite (glowing dot) --
    const seedSprite = [
        [null, null, '#ffe8a0', null, null],
        [null, '#ffe8a0', '#fff4d4', '#ffe8a0', null],
        ['#ffe8a0', '#fff4d4', '#ffffff', '#fff4d4', '#ffe8a0'],
        [null, '#ffe8a0', '#fff4d4', '#ffe8a0', null],
        [null, null, '#ffe8a0', null, null],
    ];

    // -- utility: render a sprite grid to a canvas context --
    function renderSprite(ctx, sprite, x, y, scale = 1) {
        for (let row = 0; row < sprite.length; row++) {
            for (let col = 0; col < sprite[row].length; col++) {
                const color = sprite[row][col];
                if (color) {
                    ctx.fillStyle = color;
                    ctx.fillRect(
                        x + col * scale,
                        y + row * scale,
                        scale,
                        scale
                    );
                }
            }
        }
    }

    // -- create an offscreen canvas from a sprite for fast drawing --
    function spriteToCanvas(sprite, scale = 1) {
        const width = sprite[0].length * scale;
        const height = sprite.length * scale;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        renderSprite(ctx, sprite, 0, 0, scale);
        return canvas;
    }

    // -- get the growth stage index based on days since planting --
    // flowers grow based on real time elapsed since planting - checked against Date.now() on each render
    function getGrowthStage(plantedAt, isRainy = false) {
        const now = Date.now();
        const elapsed = now - plantedAt;
        // rain makes flowers grow 2x faster
        const effectiveMs = isRainy ? elapsed * 2 : elapsed;
        const days = effectiveMs / (1000 * 60 * 60 * 24);

        if (days < 1) return 0;      // sprout
        if (days < 3) return 1;      // small plant
        if (days < 5) return 2;      // bud
        return 3;                     // full bloom
    }

    // -- get stage name for display --
    function getStageName(stage) {
        const names = ['sprout', 'young plant', 'budding', 'full bloom'];
        return names[stage] || 'unknown';
    }

    return {
        flowers,
        character,
        seedSprite,
        renderSprite,
        spriteToCanvas,
        getGrowthStage,
        getStageName,
        C,
    };
})();
