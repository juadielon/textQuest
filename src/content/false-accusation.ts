import type { AdventureSettings } from '../adventure-settings';
import type { AdventureWorld } from '../adventure-world';
import type { ContentPack } from './format';
import type { FixedAdventure } from '../fixed-adventures';
import { linkEndingProof } from '../adventure-proof';

const shortPlaces = [
  {
    id: 'village-green', name: 'Village green',
    description: ['Bunting flaps above the preserve fair. Ada Quill waits beside a crossed-out card with a brave but tired smile.'],
  },
  {
    id: 'cake-tent', name: 'Cake tent',
    description: ['Mr Bramble guards the marmalade display and insists the missing spoon proves Ada took a shortcut.'],
  },
  {
    id: 'records-desk', name: 'Records desk',
    description: ['Mrs Moss has pinned the handover count beside a clock that is, for once, right.'],
  },
  {
    id: 'witness-bench', name: 'Witness bench',
    description: ['Kit, the delivery cyclist, sits beside a basket of folded route maps. He has been waiting to say something useful.'],
  },
  {
    id: 'wash-room', name: 'Wash room',
    description: ['A drying rack holds clean cloths. One has caught a neat crescent of red jam.'],
  },
  {
    id: 'tool-cupboard', name: 'Tool cupboard',
    description: ['Table braces, spare pegs and one very determined hook hang in careful rows.'],
  },
  {
    id: 'folding-table-bay', name: 'Folding-table bay',
    description: ['A loose rail has tilted behind the cake tent. A jam smear tracks towards the gap underneath.'],
  },
  {
    id: 'judging-table', name: 'Judging table',
    description: ['The judges keep two chairs empty: one for the spoon, and one for anyone ready to explain what happened.'],
  },
] as const;

const shortExits = [
  ['village-green', 'cake-tent'],
  ['cake-tent', 'records-desk'],
  ['records-desk', 'witness-bench'],
  ['witness-bench', 'wash-room'],
  ['wash-room', 'tool-cupboard'],
  ['tool-cupboard', 'folding-table-bay'],
  ['folding-table-bay', 'judging-table'],
].flatMap(([fromPlaceId, toPlaceId], index) => [
  {
    id: `short-path-${index + 1}-out`,
    fromPlaceId,
    toPlaceId,
    locked: false,
  },
  {
    id: `short-path-${index + 1}-back`,
    fromPlaceId: toPlaceId,
    toPlaceId: fromPlaceId,
    locked: false,
  },
]);

const shortPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-green',
  places: shortPlaces,
  exits: shortExits,
  characters: [
    {
      id: 'ada', name: 'Ada Quill', placeId: 'village-green',
      description: ['The preserve helper keeps her basket closed while the accusation hangs over the green.'],
      motive: ['She wants the fair to continue without an innocent volunteer being named a thief.'],
      conversations: [
        {
          id: 'accusation', label: 'The missing spoon', aliases: ['spoon', 'accusation'],
          response: ['I carried empty baskets away at ten past ten. Mr Bramble counted the spoon later. Check the times.'],
        },
      ],
    },
    {
      id: 'bramble', name: 'Mr Bramble', placeId: 'cake-tent',
      description: ['The preserve judge has mistaken certainty for volume.'],
      motive: ['He is embarrassed that his favourite spoon vanished during judging.'],
      conversations: [
        {
          id: 'claim', label: 'His claim', aliases: ['ada', 'spoon'],
          response: ['Ada left with a basket and the spoon vanished about then. A fair judge cannot ignore that.'],
        },
      ],
    },
    {
      id: 'kit', name: 'Kit', placeId: 'witness-bench',
      description: ['The delivery cyclist checks his watch and looks pleased to remember the useful bit.'],
      motive: ['He wants to correct the timing without turning a mistake into a row.'],
      conversations: [
        {
          id: 'timing', label: 'Ada’s route', aliases: ['ada', 'basket', 'time'],
          response: ['Ada passed me on the lane before the preserve table leaned over. The jam cloth rolled after her.'],
        },
      ],
    },
    {
      id: 'moss', name: 'Mrs Moss', placeId: 'records-desk',
      description: ['The hall organiser points to the count sheet with a firm, tidy finger.'],
      motive: ['She wants every decision to rest on the records, not the loudest voice.'],
    },
  ],
  items: [
    {
      id: 'accusation-card', placeId: 'village-green', name: 'Accusation card',
      description: ['Mr Bramble’s pencilled claim says Ada left at a quarter past ten with a basket.'],
    },
    {
      id: 'jam-cloth', placeId: 'wash-room', name: 'Jam cloth',
      description: ['A cloth marked by a curved red trail and one tiny silver scratch.'],
    },
    {
      id: 'table-hook', placeId: 'tool-cupboard', name: 'Table hook',
      description: ['A bent hook made to lift loose folding-table rails without pinching fingers.'],
    },
    {
      id: 'silver-spoon', name: 'Silver spoon',
      description: ['Mr Bramble’s silver judging spoon, sticky but undamaged.'],
    },
  ],
  clues: [
    {
      id: 'late-count', placeId: 'records-desk', name: 'Late spoon count',
      text: ['The signed handover count records the spoon on the cake tent at 10:28, thirteen minutes after Ada left.'],
    },
    {
      id: 'kit-sighting', placeId: 'witness-bench', name: 'Kit’s sighting',
      text: ['Kit saw the jam cloth roll towards the folding table after Ada had already left the lane.'],
    },
    {
      id: 'jam-trail', placeId: 'wash-room', name: 'Jam trail',
      text: ['The silver scratch and curved jam mark run in the same direction as the tilted table rail.'],
    },
    {
      id: 'rail-mark', placeId: 'folding-table-bay', name: 'Rail mark',
      text: ['A spoon-shaped gap and a fresh jam rim sit beneath the loose rail, but the spoon is still trapped.'],
    },
  ],
  puzzles: [
    {
      id: 'test-accusation', placeId: 'records-desk', family: 'compare-clues',
      prompt: ['Compare Mr Bramble’s accusation with the signed spoon count.'],
      completion: ['The times disagree: Ada was already gone when the spoon was last counted.'],
    },
    {
      id: 'trace-spoon', placeId: 'wash-room', family: 'compare-clues',
      prompt: ['Match the jam cloth to Kit’s sighting and the trail towards the table.'],
      completion: ['The cloth and witness agree. Something silver slid towards the loose rail after Ada left.'],
    },
    {
      id: 'recover-spoon', placeId: 'folding-table-bay', family: 'use-item',
      prompt: ['Lift the loose table rail and check the spoon-shaped gap.'],
      completion: ['The rail lifts cleanly. Mr Bramble’s silver spoon comes free, sticky and innocent of any theft.'],
    },
    {
      id: 'clear-ada', placeId: 'judging-table', family: 'use-item',
      prompt: ['Present the recovered spoon and the timing evidence before the judges rule.'],
      completion: ['You present the spoon and the records. The judges clear Ada and call for a less dramatic announcement.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'false-accusation-short', name: 'The Marmalade Spoon Mix-Up',
      introduction: ['Mr Bramble says Ada Quill took the preserve fair’s silver judging spoon. Ada says the table moved after she left. The records, the witnesses and the jam stains are still there to test.'],
      lengths: {
        short: {
          placeIds: shortPlaces.map(({ id }) => id),
          requiredStepIds: ['test-accusation', 'trace-spoon', 'recover-spoon', 'clear-ada'],
        },
        medium: { placeIds: [], requiredStepIds: [] },
        long: { placeIds: [], requiredStepIds: [] },
      },
      dependencies: {
        'test-accusation': [],
        'trace-spoon': ['test-accusation'],
        'recover-spoon': ['trace-spoon'],
        'clear-ada': ['recover-spoon'],
      },
      endingIds: ['fair-reveal-short'],
    },
  ],
  endings: [
    {
      id: 'fair-reveal-short',
      conditions: {},
      text: ['Ada left before the spoon was last counted, the jam trail led under the loose table, and the spoon was still in the cake tent. You found it, returned it to the display and asked the judges to clear Ada. They do.'],
    },
  ],
  solution: {
    steps: [
      {
        id: 'test-accusation', placeId: 'records-desk',
        conditions: { itemsHeld: ['accusation-card'], cluesRevealed: ['late-count'] },
        effects: [],
      },
      {
        id: 'trace-spoon', placeId: 'wash-room',
        conditions: {
          itemsHeld: ['jam-cloth'],
          cluesRevealed: ['kit-sighting', 'jam-trail'],
          stepsDone: ['test-accusation'],
        },
        effects: [],
      },
      {
        id: 'recover-spoon', placeId: 'folding-table-bay',
        conditions: {
          itemsHeld: ['table-hook'],
          cluesRevealed: ['rail-mark'],
          stepsDone: ['trace-spoon'],
        },
        effects: [{ kind: 'give-item', itemId: 'silver-spoon' }],
      },
      {
        id: 'clear-ada', placeId: 'judging-table',
        conditions: {
          itemsHeld: ['silver-spoon'],
          stepsDone: ['recover-spoon'],
        },
        effects: [],
      },
    ],
    goal: {
      placeId: 'judging-table',
      conditions: {
        stepsDone: ['test-accusation', 'trace-spoon', 'recover-spoon', 'clear-ada'],
      },
    },
  },
} as const satisfies ContentPack;

const shortSettings: AdventureSettings = {
  seed: 0,
  length: 'short',
  genre: 'cosy-mystery',
  catalogueId: 'false-accusation-short',
};

const shortWorld: AdventureWorld = {
  startPlaceId: shortPack.startPlaceId,
  places: shortPack.places.map(({ id }) => ({ id })),
  exits: shortPack.exits,
  items: shortPack.items.map(({ id, ...item }) =>
    'placeId' in item ? { id, placeId: item.placeId } : { id }),
  clues: shortPack.clues.map(({ id, ...clue }) =>
    'placeId' in clue ? { id, placeId: clue.placeId } : { id }),
  solution: shortPack.solution,
};

const falseAccusationShort: FixedAdventure = {
  id: 'false-accusation-short',
  shareWord: 'falseaccusationshort',
  settings: shortSettings,
  pack: shortPack,
  world: shortWorld,
  plot: shortPack.plots[0],
  proof: {
    facts: [
      {
        id: 'timing-disproved',
        claim: 'Ada left before the spoon was last counted.',
        sourceStepId: 'test-accusation',
      },
      {
        id: 'spoon-route',
        claim: 'The cloth, witness and jam trail show the spoon slid towards the loose table.',
        sourceStepId: 'trace-spoon',
      },
      {
        id: 'spoon-recovered',
        claim: 'The player recovered the spoon from beneath the loose table.',
        sourceStepId: 'recover-spoon',
        entityRefs: [{ kind: 'place', id: 'cake-tent' }],
      },
      {
        id: 'ada-cleared',
        claim: 'The player returned the spoon and explicitly cleared Ada before the judges.',
        sourceStepId: 'clear-ada',
      },
    ],
    storyPurpose: {
      text: 'Clear Ada Quill of a false accusation and prove how the missing spoon ended up.',
      factIds: ['timing-disproved', 'spoon-route', 'spoon-recovered', 'ada-cleared'],
    },
    objective: {
      text: 'Clear Ada Quill of the missing-spoon accusation and prove how the spoon ended up beneath the table.',
      factIds: ['timing-disproved', 'spoon-route', 'spoon-recovered', 'ada-cleared'],
    },
    ending: linkEndingProof(
      'fair-reveal-short',
      'Ada left before the spoon was last counted, the jam trail led under the loose table, and the spoon was still in the cake tent. You found it, returned it to the display and asked the judges to clear Ada. They do.',
      ['timing-disproved', 'spoon-route', 'spoon-recovered', 'ada-cleared'],
    ),
  },
};

const mediumPlaces = [
  {
    id: 'village-green', name: 'Village green',
    description: ['The preserve fair pauses under its bunting while Ada Quill faces a charge that has travelled faster than the facts.'],
  },
  {
    id: 'cake-tent', name: 'Cake tent',
    description: ['Mr Bramble’s empty spoon holder sits beside a cake with a slightly apologetic lean.'],
  },
  {
    id: 'records-hall', name: 'Records hall',
    description: ['Mrs Moss has laid the spoon handover count beside the fair’s old brass clock.'],
  },
  {
    id: 'clock-lane', name: 'Clock lane',
    description: ['A route slips hangs from the clock post in a plastic folder labelled “Please return”.'],
  },
  {
    id: 'bicycle-shed', name: 'Bicycle shed',
    description: ['Kit oils a delivery bicycle beside the map showing Ada’s short route to the allotments.'],
  },
  {
    id: 'kitchen-lane', name: 'Kitchen lane',
    description: ['The narrow lane links the judging area to the wash tent without passing the storage pantry.'],
  },
  {
    id: 'wash-tent', name: 'Wash tent',
    description: ['Clean cloths wait on hooks. A red-stained cloth has a shiny curved scrape down one edge.'],
  },
  {
    id: 'drying-rack', name: 'Drying rack',
    description: ['A streak of jam crosses the rack from table height, then curls towards the service lane.'],
  },
  {
    id: 'equipment-yard', name: 'Equipment yard',
    description: ['Folding tables are stacked around a chalk plan of yesterday’s fair layout.'],
  },
  {
    id: 'hinge-bench', name: 'Hinge bench',
    description: ['Rowan, the table repairer, has marked every loose hinge with a square of blue tape.'],
  },
  {
    id: 'tool-store', name: 'Tool store',
    description: ['The long rail hook waits with a note that says “Lift, do not yank”.'],
  },
  {
    id: 'folding-table-bay', name: 'Folding-table bay',
    description: ['The cake tent’s table sits crooked. Jam follows a thin line into a rail-shaped gap.'],
  },
  {
    id: 'pantry', name: 'Pantry',
    description: ['Every official spoon has a numbered slot, and the judging spoon has never been logged here.'],
  },
  {
    id: 'display-aisle', name: 'Display aisle',
    description: ['The display labels point to the pantry list and leave the judging spoon route noticeably blank.'],
  },
  {
    id: 'evidence-room', name: 'Evidence room',
    description: ['Mrs Moss has cleared one desk for the two evidence threads. A second chair is waiting for Ada.'],
  },
  {
    id: 'judging-table', name: 'Judging table',
    description: ['The judges have stopped pretending to shuffle papers and are ready for an actual explanation.'],
  },
] as const;

const mediumExits = [
  ['village-green', 'cake-tent'],
  ['cake-tent', 'records-hall'],
  ['records-hall', 'clock-lane'],
  ['clock-lane', 'bicycle-shed'],
  ['bicycle-shed', 'kitchen-lane'],
  ['kitchen-lane', 'wash-tent'],
  ['wash-tent', 'drying-rack'],
  ['drying-rack', 'equipment-yard'],
  ['equipment-yard', 'hinge-bench'],
  ['hinge-bench', 'tool-store'],
  ['tool-store', 'folding-table-bay'],
  ['folding-table-bay', 'pantry'],
  ['pantry', 'display-aisle'],
  ['display-aisle', 'evidence-room'],
  ['evidence-room', 'judging-table'],
].flatMap(([fromPlaceId, toPlaceId], index) => [
  {
    id: `medium-path-${index + 1}-out`,
    fromPlaceId,
    toPlaceId,
    locked: [2, 4, 7, 9, 11, 13, 14].includes(index),
  },
  { id: `medium-path-${index + 1}-back`, fromPlaceId: toPlaceId, toPlaceId: fromPlaceId, locked: false },
]);

const mediumPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-green',
  places: mediumPlaces,
  exits: mediumExits,
  characters: [
    {
      id: 'ada', name: 'Ada Quill', placeId: 'village-green',
      description: ['Ada keeps the empty basket balanced against one knee and waits for someone to test the claim.'],
      motive: ['She wants her good record and the fair’s calm restored.'],
      conversations: [
        {
          id: 'route', label: 'Her route', aliases: ['clock lane', 'basket', 'spoon'],
          response: ['I left by the clock lane after the ten-past basket run. The delivery receipt should show where I went.'],
        },
      ],
    },
    {
      id: 'bramble', name: 'Mr Bramble', placeId: 'cake-tent',
      description: ['The judge watches the empty holder as though it might confess at any moment.'],
      motive: ['He fears a judging error and has rushed to blame the nearest departing basket.'],
      conversations: [
        {
          id: 'claim', label: 'Ada and the spoon', aliases: ['ada', 'spoon', 'claim'],
          response: ['Ada left with a basket at a quarter past ten. My spoon was gone when I looked next. That is my claim.'],
        },
      ],
    },
    {
      id: 'moss', name: 'Mrs Moss', placeId: 'records-hall',
      description: ['The hall organiser has separated signed records from rumours with two very different trays.'],
      motive: ['She wants the accusation measured against the official count.'],
    },
    {
      id: 'kit', name: 'Kit', placeId: 'bicycle-shed',
      description: ['The delivery cyclist holds out a route map with one clear line drawn through it.'],
      motive: ['He can independently place Ada away from the cake tent.'],
      conversations: [
        {
          id: 'route', label: 'Ada’s delivery route', aliases: ['ada', 'time', 'receipt'],
          response: ['Ada passed the bicycle shed before the spoon count changed. I remember because she rang her ridiculous bell twice.'],
        },
      ],
    },
    {
      id: 'rowan', name: 'Rowan', placeId: 'hinge-bench',
      description: ['The table repairer has a calm manner and a pocket full of blue hinge tape.'],
      motive: ['He wants the physical evidence to explain the table without assigning blame.'],
      conversations: [
        {
          id: 'table', label: 'The loose table', aliases: ['hinge', 'rail', 'spoon'],
          response: ['The cake table tilted at one corner. A smooth round object would follow the jam towards the loose rail.'],
        },
      ],
    },
  ],
  items: [
    {
      id: 'accusation-card', placeId: 'village-green', name: 'Accusation card',
      description: ['Mr Bramble’s note says the spoon vanished near a quarter past ten, when Ada left with her basket.'],
    },
    {
      id: 'jam-cloth', placeId: 'wash-tent', name: 'Jam cloth',
      description: ['The cloth carries a red curve and a thin silver scrape, both facing the tilted table.'],
    },
    {
      id: 'table-hook', placeId: 'tool-store', name: 'Table hook',
      description: ['A padded hook for lifting a loose table rail without bending it.'],
    },
    {
      id: 'silver-spoon', name: 'Silver spoon',
      description: ['Mr Bramble’s judging spoon, jammed beneath the rail but not scratched.'],
    },
    {
      id: 'pantry-sheet', placeId: 'pantry', name: 'Pantry sheet',
      description: ['The signed pantry sheet has no entry for Mr Bramble’s spoon.'],
    },
    {
      id: 'evidence-folio', placeId: 'evidence-room', name: 'Evidence folio',
      description: ['An empty folio with separate spaces for the timing thread and the table thread.'],
    },
  ],
  clues: [
    {
      id: 'official-count', placeId: 'records-hall', name: 'Official spoon count',
      text: ['The signed count confirms the spoon was present at 10:24, well after Ada left.'],
    },
    {
      id: 'departure-record', placeId: 'clock-lane', name: 'Departure record',
      text: ['Ada signed out at 10:12, with Kit’s counter-signature beneath it.'],
    },
    {
      id: 'kit-sighting', placeId: 'bicycle-shed', name: 'Kit’s sighting',
      text: ['Kit saw Ada at the bicycle shed before 10:15, travelling away from the spoon display.'],
    },
    {
      id: 'jam-track', placeId: 'drying-rack', name: 'Jam track',
      text: ['The jam cloth’s curve matches a trail that ends at the loose table rail.'],
    },
    {
      id: 'rail-sketch', placeId: 'equipment-yard', name: 'Rail sketch',
      text: ['A measured drawing shows a low gap beneath the cake table’s loose rail.'],
    },
    {
      id: 'hinge-mark', placeId: 'hinge-bench', name: 'Hinge mark',
      text: ['The fresh blue tape and rail sketch agree that the table can tip a rounded object under itself.'],
    },
    {
      id: 'rail-gap', placeId: 'folding-table-bay', name: 'Rail gap',
      text: ['The spoon-shaped gap contains a silver glint and a jam edge.'],
    },
    {
      id: 'blank-transfer', placeId: 'display-aisle', name: 'Blank transfer entry',
      text: ['The display aisle log has no lawful spoon transfer to the pantry or a person.'],
    },
    {
      id: 'joined-record', placeId: 'evidence-room', name: 'Joined record',
      text: ['The folio places the last sighting, the table marks and the pantry omission on one timeline.'],
    },
  ],
  puzzles: [
    {
      id: 'test-stated-time', placeId: 'records-hall', family: 'compare-clues',
      prompt: ['Check Mr Bramble’s accusation against the signed spoon count.'],
      completion: ['The accusation cannot fit the official time. The spoon remained on display after Ada left.'],
    },
    {
      id: 'verify-ada-route', placeId: 'bicycle-shed', family: 'compare-clues',
      prompt: ['Match Ada’s departure receipt to the cyclist’s sighting.'],
      completion: ['The receipt and witness put Ada on the clock lane, away from the cake tent.'],
    },
    {
      id: 'trace-jam', placeId: 'drying-rack', family: 'compare-clues',
      prompt: ['Match the cloth’s jam curve to the trail on the rack.'],
      completion: ['The jam and silver scrape draw a path from the wash area to the folding table.'],
    },
    {
      id: 'test-table-theory', placeId: 'hinge-bench', family: 'compare-clues',
      prompt: ['Lay the jam cloth against the marked hinge and the rail sketch.'],
      completion: ['The tilted rail would roll a spoon below the table without anyone carrying it away.'],
    },
    {
      id: 'recover-spoon', placeId: 'folding-table-bay', family: 'use-item',
      prompt: ['Lift the table rail and recover whatever the gap holds.'],
      completion: ['The rail rises just enough. The silver spoon slides out along the jam trail.'],
    },
    {
      id: 'rule-out-pantry', placeId: 'display-aisle', family: 'compare-clues',
      prompt: ['Use the pantry sheet to check the missing transfer on the display log.'],
      completion: ['No pantry transfer happened. The spoon was not moved through the storage route.'],
    },
    {
      id: 'assemble-case', placeId: 'evidence-room', family: 'compare-clues',
      prompt: ['Join the timing and table threads in the evidence folio.'],
      completion: ['Both threads converge: Ada left before the last count, and the spoon travelled under the table after that.'],
    },
    {
      id: 'clear-ada', placeId: 'judging-table', family: 'use-item',
      prompt: ['Return the spoon and ask the judges to clear Ada.'],
      completion: ['You return the spoon, and the judges clear Ada before Mr Bramble can invent a second accusation.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'false-accusation-medium', name: 'The Marmalade Spoon Mix-Up: Two Trails',
      introduction: ['Mr Bramble says Ada Quill took the silver judging spoon. Ada says she left early, while the table crew says the display shifted by itself. Two evidence trails must meet before the judges rule.'],
      lengths: {
        short: { placeIds: [], requiredStepIds: [] },
        medium: {
          placeIds: mediumPlaces.map(({ id }) => id),
          requiredStepIds: [
            'test-stated-time', 'verify-ada-route', 'trace-jam', 'test-table-theory',
            'recover-spoon', 'rule-out-pantry', 'assemble-case', 'clear-ada',
          ],
        },
        long: { placeIds: [], requiredStepIds: [] },
      },
      dependencies: {
        'test-stated-time': [],
        'verify-ada-route': ['test-stated-time'],
        'trace-jam': [],
        'test-table-theory': ['trace-jam'],
        'recover-spoon': ['test-table-theory'],
        'rule-out-pantry': ['recover-spoon'],
        'assemble-case': ['verify-ada-route', 'rule-out-pantry'],
        'clear-ada': ['assemble-case'],
      },
      endingIds: ['fair-reveal-medium'],
    },
  ],
  endings: [
    {
      id: 'fair-reveal-medium',
      conditions: {},
      text: ['Ada’s signed route and the later spoon count break the timing claim, while the cloth, rail marks and empty pantry point to the loose table. You recover and return the spoon, assemble the facts and ask the judges to clear Ada. They do.'],
    },
  ],
  solution: {
    steps: [
      {
        id: 'test-stated-time', placeId: 'records-hall',
        conditions: { itemsHeld: ['accusation-card'], cluesRevealed: ['official-count'] },
        effects: [{ kind: 'unlock-exit', exitId: 'medium-path-3-out' }],
      },
      {
        id: 'verify-ada-route', placeId: 'bicycle-shed',
        conditions: {
          itemsHeld: ['accusation-card'], cluesRevealed: ['departure-record', 'kit-sighting'],
          stepsDone: ['test-stated-time'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'medium-path-5-out' }],
      },
      {
        id: 'trace-jam', placeId: 'drying-rack',
        conditions: { itemsHeld: ['jam-cloth'], cluesRevealed: ['jam-track'] },
        effects: [{ kind: 'unlock-exit', exitId: 'medium-path-8-out' }],
      },
      {
        id: 'test-table-theory', placeId: 'hinge-bench',
        conditions: {
          itemsHeld: ['jam-cloth'], cluesRevealed: ['rail-sketch', 'hinge-mark'],
          stepsDone: ['trace-jam'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'medium-path-10-out' }],
      },
      {
        id: 'recover-spoon', placeId: 'folding-table-bay',
        conditions: {
          itemsHeld: ['table-hook'], cluesRevealed: ['rail-gap'], stepsDone: ['test-table-theory'],
        },
        effects: [
          { kind: 'give-item', itemId: 'silver-spoon' },
          { kind: 'unlock-exit', exitId: 'medium-path-12-out' },
        ],
      },
      {
        id: 'rule-out-pantry', placeId: 'display-aisle',
        conditions: {
          itemsHeld: ['pantry-sheet'], cluesRevealed: ['blank-transfer'],
          stepsDone: ['recover-spoon'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'medium-path-14-out' }],
      },
      {
        id: 'assemble-case', placeId: 'evidence-room',
        conditions: {
          itemsHeld: ['evidence-folio'], cluesRevealed: ['joined-record'],
          stepsDone: ['verify-ada-route', 'rule-out-pantry'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'medium-path-15-out' }],
      },
      {
        id: 'clear-ada', placeId: 'judging-table',
        conditions: { itemsHeld: ['silver-spoon'], stepsDone: ['assemble-case'] },
        effects: [],
      },
    ],
    goal: {
      placeId: 'judging-table',
      conditions: {
        stepsDone: [
          'test-stated-time', 'verify-ada-route', 'trace-jam', 'test-table-theory',
          'recover-spoon', 'rule-out-pantry', 'assemble-case', 'clear-ada',
        ],
      },
    },
  },
} as const satisfies ContentPack;

const mediumSettings: AdventureSettings = {
  seed: 0,
  length: 'medium',
  genre: 'cosy-mystery',
  catalogueId: 'false-accusation-medium',
};

const mediumWorld: AdventureWorld = {
  startPlaceId: mediumPack.startPlaceId,
  places: mediumPack.places.map(({ id }) => ({ id })),
  exits: mediumPack.exits,
  items: mediumPack.items.map(({ id, ...item }) =>
    'placeId' in item ? { id, placeId: item.placeId } : { id }),
  clues: mediumPack.clues.map(({ id, ...clue }) =>
    'placeId' in clue ? { id, placeId: clue.placeId } : { id }),
  solution: mediumPack.solution,
};

const falseAccusationMedium: FixedAdventure = {
  id: 'false-accusation-medium',
  shareWord: 'falseaccusationmedium',
  settings: mediumSettings,
  pack: mediumPack,
  world: mediumWorld,
  plot: mediumPack.plots[0],
  proof: {
    facts: [
      { id: 'time-contradicted', claim: 'The spoon was counted after Ada left.', sourceStepId: 'test-stated-time' },
      { id: 'route-verified', claim: 'Ada followed the signed clock-lane route away from the spoon.', sourceStepId: 'verify-ada-route' },
      { id: 'jam-trail-proved', claim: 'The jam-marked cloth followed a path to the table.', sourceStepId: 'trace-jam' },
      { id: 'table-moved-spoon', claim: 'The loose rail could move the spoon beneath the table without a person.', sourceStepId: 'test-table-theory' },
      { id: 'spoon-recovered', claim: 'The player recovered the spoon from the rail gap.', sourceStepId: 'recover-spoon' },
      { id: 'pantry-route-ruled-out', claim: 'No recorded pantry transfer moved the spoon.', sourceStepId: 'rule-out-pantry' },
      { id: 'threads-converged', claim: 'The timing and table evidence support the same fair explanation.', sourceStepId: 'assemble-case' },
      { id: 'ada-cleared', claim: 'The player returned the spoon and asked the judges to clear Ada.', sourceStepId: 'clear-ada' },
    ],
    storyPurpose: {
      text: 'Clear Ada Quill of a false accusation and prove how the missing spoon ended up.',
      factIds: [
        'time-contradicted', 'route-verified', 'jam-trail-proved', 'table-moved-spoon',
        'spoon-recovered', 'pantry-route-ruled-out', 'threads-converged', 'ada-cleared',
      ],
    },
    objective: {
      text: 'Clear Ada Quill by joining the timing evidence and the table-movement trail, then prove the explanation.',
      factIds: [
        'time-contradicted', 'route-verified', 'jam-trail-proved', 'table-moved-spoon',
        'spoon-recovered', 'pantry-route-ruled-out', 'threads-converged', 'ada-cleared',
      ],
    },
    ending: linkEndingProof(
      'fair-reveal-medium',
      'Ada’s signed route and the later spoon count break the timing claim, while the cloth, rail marks and empty pantry point to the loose table. You recover and return the spoon, assemble the facts and ask the judges to clear Ada. They do.',
      [
        'time-contradicted', 'route-verified', 'jam-trail-proved', 'table-moved-spoon',
        'spoon-recovered', 'pantry-route-ruled-out', 'threads-converged', 'ada-cleared',
      ],
    ),
  },
};

const longPlaces = [
  {
    id: 'village-green', name: 'Village green',
    description: ['The preserve fair carries on politely while a missing spoon threatens to become the day’s least dignified scandal.'],
  },
  {
    id: 'cake-tent', name: 'Cake tent',
    description: ['Mr Bramble stands over the empty spoon holder as if stillness might improve an uncertain accusation.'],
  },
  {
    id: 'records-office', name: 'Records office',
    description: ['Mrs Moss has set the official count, Ada’s rota and Mr Bramble’s claim on three separate clips.'],
  },
  {
    id: 'clock-lane', name: 'Clock lane',
    description: ['The brass clock and its signed route slips are visible from the fair gate.'],
  },
  {
    id: 'bicycle-shed', name: 'Bicycle shed',
    description: ['Kit has drawn Ada’s quick delivery route in blue pencil across the shed map.'],
  },
  {
    id: 'witness-bench', name: 'Witness bench',
    description: ['Two independent witnesses have written down who passed before the conversation became noisy.'],
  },
  {
    id: 'route-map-kiosk', name: 'Route map kiosk',
    description: ['The clock lane ends here at the allotments, beyond the cake tent and its disputed spoon.'],
  },
  {
    id: 'allotment-gate', name: 'Allotment gate',
    description: ['The gate book records Ada’s arrival and the empty basket she brought back from the fair.'],
  },
  {
    id: 'pantry', name: 'Pantry',
    description: ['Mrs Moss’s numbered key board makes a person’s access unusually easy to check.'],
  },
  {
    id: 'storage-office', name: 'Storage office',
    description: ['The storage ledger separates the judging display from the locked pantry route.'],
  },
  {
    id: 'cutlery-cabinet', name: 'Cutlery cabinet',
    description: ['Every stored spoon sits in a numbered velvet slot except the judging spoon, which was never put there.'],
  },
  {
    id: 'serving-hatch', name: 'Serving hatch',
    description: ['A signed transfer slipsheet hangs beside the hatch used for ordinary cutlery.'],
  },
  {
    id: 'access-ledger-room', name: 'Access ledger room',
    description: ['The room keeps a route plan for every pantry key, with an exact return time beside it.'],
  },
  {
    id: 'lock-cupboard', name: 'Lock cupboard',
    description: ['The cupboard’s lock log shows no opening that could carry the spoon through the pantry.'],
  },
  {
    id: 'cleaning-alcove', name: 'Cleaning alcove',
    description: ['Clean pans and a dry floor confirm that the access records describe a quiet route, not a hidden spoon trail.'],
  },
  {
    id: 'wash-tent', name: 'Wash tent',
    description: ['A jam-marked cloth rests beside the cake tent’s service exit.'],
  },
  {
    id: 'drying-rack', name: 'Drying rack',
    description: ['A red trail and a silver scratch cross the floor from the rack towards the display area.'],
  },
  {
    id: 'display-aisle', name: 'Display aisle',
    description: ['A photograph of the fair setup shows the cake table level before the late judging count.'],
  },
  {
    id: 'equipment-yard', name: 'Equipment yard',
    description: ['Rowan has recreated the table’s tilt with two blocks and the patience of a person tired of guessing.'],
  },
  {
    id: 'hinge-bench', name: 'Hinge bench',
    description: ['A measured hinge board makes the table’s change in angle visible without lifting anything.'],
  },
  {
    id: 'tool-store', name: 'Tool store',
    description: ['A padded rail hook sits ready beneath a sign that says “Ask before rescuing cutlery”.'],
  },
  {
    id: 'folding-table-bay', name: 'Folding-table bay',
    description: ['The loose rail is jammed at the exact angle predicted by the photograph and hinge test.'],
  },
  {
    id: 'evidence-room', name: 'Evidence room',
    description: ['Three empty columns wait for the timing, access and table-movement trails.'],
  },
  {
    id: 'judging-table', name: 'Judging table',
    description: ['Mr Bramble, Ada and the judges have gathered for the answer, with tea available but not compulsory.'],
  },
] as const;

const longPaths = [
  ['village-green', 'cake-tent'],
  ['cake-tent', 'records-office'],
  ['records-office', 'clock-lane'],
  ['clock-lane', 'bicycle-shed'],
  ['bicycle-shed', 'witness-bench'],
  ['witness-bench', 'route-map-kiosk'],
  ['route-map-kiosk', 'allotment-gate'],
  ['allotment-gate', 'village-green'],
  ['village-green', 'pantry'],
  ['pantry', 'storage-office'],
  ['storage-office', 'cutlery-cabinet'],
  ['cutlery-cabinet', 'serving-hatch'],
  ['serving-hatch', 'access-ledger-room'],
  ['access-ledger-room', 'lock-cupboard'],
  ['lock-cupboard', 'cleaning-alcove'],
  ['cleaning-alcove', 'village-green'],
  ['village-green', 'wash-tent'],
  ['wash-tent', 'drying-rack'],
  ['drying-rack', 'display-aisle'],
  ['display-aisle', 'equipment-yard'],
  ['equipment-yard', 'hinge-bench'],
  ['hinge-bench', 'tool-store'],
  ['tool-store', 'folding-table-bay'],
  ['folding-table-bay', 'evidence-room'],
  ['evidence-room', 'judging-table'],
] as const;

const longLockedPathIndexes = new Set([2, 4, 7, 8, 10, 12, 14, 15, 16, 18, 20, 21, 23, 24]);
const noReturnPathIndexes = new Set([7, 15]);
const longExits = longPaths.flatMap(([fromPlaceId, toPlaceId], index) => [
  {
    id: `long-path-${index + 1}-out`,
    fromPlaceId,
    toPlaceId,
    locked: longLockedPathIndexes.has(index),
  },
  ...noReturnPathIndexes.has(index) ? [] : [{
    id: `long-path-${index + 1}-back`,
    fromPlaceId: toPlaceId,
    toPlaceId: fromPlaceId,
    locked: false,
  }],
]);

const longPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-green',
  places: longPlaces,
  exits: longExits,
  characters: [
    {
      id: 'ada', name: 'Ada Quill', placeId: 'village-green',
      description: ['Ada keeps her empty basket beside her and asks the evidence, rather than her reputation, to do the talking.'],
      motive: ['She wants the accusation answered fairly without turning the fair into a feud.'],
      conversations: [
        {
          id: 'claim', label: 'Her account', aliases: ['route', 'spoon', 'accusation'],
          response: ['I took one empty basket to the allotment gate. Check the signed route, the storage access and what happened to the table after that.'],
        },
      ],
    },
    {
      id: 'bramble', name: 'Mr Bramble', placeId: 'cake-tent',
      description: ['The judge repeats the accusation more carefully each time, but careful repetition is still repetition.'],
      motive: ['He wants his missing spoon explained, though he has mistaken a nearby basket for proof.'],
      conversations: [
        {
          id: 'claim', label: 'His accusation', aliases: ['ada', 'spoon', 'timing'],
          response: ['Ada left with a basket around the time I noticed the spoon had gone. Show me if any record disagrees.'],
        },
      ],
    },
    {
      id: 'moss', name: 'Mrs Moss', placeId: 'records-office',
      description: ['The hall organiser has prepared three clipboards and a neutral expression.'],
      motive: ['She wants the timing, access and physical evidence tested separately.'],
    },
    {
      id: 'kit', name: 'Kit', placeId: 'bicycle-shed',
      description: ['The delivery cyclist checks a blue route line with the self-satisfaction of a useful witness.'],
      motive: ['He can place Ada away from the cake tent independently of her own story.'],
    },
    {
      id: 'iona', name: 'Iona', placeId: 'storage-office',
      description: ['The storekeeper holds the key ledger open to the fair’s access page.'],
      motive: ['She wants to prove no one used the pantry route to hide or carry the spoon.'],
    },
    {
      id: 'rowan', name: 'Rowan', placeId: 'hinge-bench',
      description: ['The table repairer has measured the tilt twice and written the same answer both times.'],
      motive: ['He wants the spoon’s movement explained without a person having to be guilty.'],
    },
  ],
  items: [
    {
      id: 'accusation-card', placeId: 'village-green', name: 'Accusation card',
      description: ['Mr Bramble’s claim says Ada left the cake tent with a basket near the spoon’s disappearance.'],
    },
    {
      id: 'key-register', placeId: 'pantry', name: 'Key register',
      description: ['The numbered pantry key register records every issued key and return.'],
    },
    {
      id: 'jam-cloth', placeId: 'wash-tent', name: 'Jam cloth',
      description: ['The cloth has a curved jam mark and a small silver scrape pointing towards the display.'],
    },
    {
      id: 'table-photograph', placeId: 'display-aisle', name: 'Table photograph',
      description: ['The fair photograph shows the cake table level before the final judging count.'],
    },
    {
      id: 'table-hook', placeId: 'tool-store', name: 'Table hook',
      description: ['A padded hook made to lift the loose rail without damaging the table.'],
    },
    {
      id: 'silver-spoon', name: 'Silver spoon',
      description: ['Mr Bramble’s jam-stained judging spoon, found inside the table rail’s hidden space.'],
    },
    {
      id: 'evidence-folio', placeId: 'evidence-room', name: 'Evidence folio',
      description: ['A folio with three equal sections for the timing, access and object trails.'],
    },
  ],
  clues: [
    {
      id: 'official-count', placeId: 'records-office', name: 'Official spoon count',
      text: ['The signed count places the spoon at the display twelve minutes after Ada’s recorded departure.'],
    },
    {
      id: 'departure-record', placeId: 'clock-lane', name: 'Departure record',
      text: ['Ada’s signed route slip leaves the cake tent before the final spoon count.'],
    },
    {
      id: 'witness-docket', placeId: 'witness-bench', name: 'Witness docket',
      text: ['Two witnesses independently record Ada reaching the allotment route with an empty basket.'],
    },
    {
      id: 'cyclist-sighting', placeId: 'bicycle-shed', name: 'Cyclist sighting',
      text: ['Kit saw Ada ride away from the cake tent at the exact time on her receipt.'],
    },
    {
      id: 'allotment-record', placeId: 'allotment-gate', name: 'Allotment record',
      text: ['The allotment gate log confirms Ada arrived with an empty basket before the accusation began.'],
    },
    {
      id: 'transfer-slip', placeId: 'cutlery-cabinet', name: 'Transfer slip',
      text: ['The cutlery transfer slip has no line for the missing silver judging spoon.'],
    },
    {
      id: 'access-map', placeId: 'access-ledger-room', name: 'Access map',
      text: ['The plan shows every cupboard and hatch a pantry user could reach.'],
    },
    {
      id: 'key-use', placeId: 'storage-office', name: 'Key use',
      text: ['No pantry key was missing during the spoon’s disputed interval.'],
    },
    {
      id: 'blank-transfer', placeId: 'serving-hatch', name: 'Blank transfer',
      text: ['The serving log has no signed transfer that could put the judging spoon into the pantry route.'],
    },
    {
      id: 'lock-event', placeId: 'lock-cupboard', name: 'Lock event',
      text: ['The cupboard stayed locked while the access map was unchanged. No carried spoon crossed that route.'],
    },
    {
      id: 'jam-track', placeId: 'drying-rack', name: 'Jam track',
      text: ['The cloth’s curved mark and silver scrape match a trail leading towards the table rail.'],
    },
    {
      id: 'tilt-change', placeId: 'equipment-yard', name: 'Tilt change',
      text: ['The tabletop changed from level to the angle in the photograph, creating a smooth path towards the rail.'],
    },
    {
      id: 'hinge-gauge', placeId: 'hinge-bench', name: 'Hinge gauge',
      text: ['The wooden gauge is marked at the table rail’s later angle.'],
    },
    {
      id: 'hinge-measure', placeId: 'hinge-bench', name: 'Hinge measure',
      text: ['The measured hinge now matches the later angle, and a rounded spoon would roll into its rail gap.'],
    },
    {
      id: 'rail-gap', placeId: 'folding-table-bay', name: 'Rail gap',
      text: ['A silver glint and a jam rim wait inside the loose rail.'],
    },
    {
      id: 'three-thread-record', placeId: 'evidence-room', name: 'Three-thread record',
      text: ['The completed record joins Ada’s route, the closed access paths and the tested object movement.'],
    },
  ],
  puzzles: [
    {
      id: 'test-stated-time', placeId: 'records-office', family: 'compare-clues',
      prompt: ['Test Mr Bramble’s timing claim against the official spoon count.'],
      completion: ['The last count happened after Ada left. The timing part of the accusation no longer works.'],
    },
    {
      id: 'verify-delivery-route', placeId: 'bicycle-shed', family: 'compare-clues',
      prompt: ['Match Ada’s departure receipt to Kit’s independent sighting.'],
      completion: ['The signed route and cyclist put Ada away from the cake tent.'],
    },
    {
      id: 'confirm-allotment-arrival', placeId: 'allotment-gate', family: 'compare-clues',
      prompt: ['Check the witness docket against the allotment gate record.'],
      completion: ['Two witnesses and the gate record place Ada beyond the disputed route with an empty basket.'],
    },
    {
      id: 'check-key-access', placeId: 'storage-office', family: 'compare-clues',
      prompt: ['Compare the key register with the fair’s storage use.'],
      completion: ['No pantry key disappeared during the spoon interval, so the claimed carried-spoon route was not available.'],
    },
    {
      id: 'rule-out-cutlery-transfer', placeId: 'serving-hatch', family: 'compare-clues',
      prompt: ['Use the key register to test the transfer slip against the serving-hatch log.'],
      completion: ['No official transfer moved the spoon through the serving hatch or pantry.'],
    },
    {
      id: 'close-access-route', placeId: 'lock-cupboard', family: 'compare-clues',
      prompt: ['Use the key register to compare the access map with the cupboard’s event record.'],
      completion: ['Every possible pantry path stays closed while the spoon is missing. The accusation needs a different route.'],
    },
    {
      id: 'trace-jam-cloth', placeId: 'drying-rack', family: 'compare-clues',
      prompt: ['Match the jam cloth to the track towards the display.'],
      completion: ['The silver scrape and jam curve follow a continuous route towards the table rail.'],
    },
    {
      id: 'test-table-change', placeId: 'equipment-yard', family: 'compare-clues',
      prompt: ['Compare the table photograph with Rowan’s tilt test.'],
      completion: ['The table changed angle after the photograph, creating the path that the marks now show.'],
    },
    {
      id: 'measure-hinge-path', placeId: 'hinge-bench', family: 'compare-clues',
      prompt: ['Compare the table photograph and hinge gauge with the measured spoon path.'],
      completion: ['The measured rail angle guides a round spoon under the table without a hand carrying it.'],
    },
    {
      id: 'recover-spoon', placeId: 'folding-table-bay', family: 'use-item',
      prompt: ['Lift the loose rail at the measured point.'],
      completion: ['The hook lifts the rail. Mr Bramble’s spoon slides out along the jam mark.'],
    },
    {
      id: 'converge-evidence', placeId: 'evidence-room', family: 'compare-clues',
      prompt: ['Join the timing, access and object-movement records in one fair explanation.'],
      completion: ['All three threads converge: Ada left, the storage route stayed closed and the table moved the spoon.'],
    },
    {
      id: 'clear-ada', placeId: 'judging-table', family: 'use-item',
      prompt: ['Return the spoon and ask the judges to act on the converged proof.'],
      completion: ['You return the spoon and ask for the explicit ruling. The judges clear Ada of the accusation.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'false-accusation-long', name: 'The Marmalade Spoon Mix-Up: Three Threads',
      introduction: ['Mr Bramble accuses Ada Quill of taking the preserve fair’s judging spoon. Timing records, storage access and the table’s changed angle offer three separate tests of that claim.'],
      lengths: {
        short: { placeIds: [], requiredStepIds: [] },
        medium: { placeIds: [], requiredStepIds: [] },
        long: {
          placeIds: longPlaces.map(({ id }) => id),
          requiredStepIds: [
            'test-stated-time', 'verify-delivery-route', 'confirm-allotment-arrival',
            'check-key-access', 'rule-out-cutlery-transfer', 'close-access-route',
            'trace-jam-cloth', 'test-table-change', 'measure-hinge-path',
            'recover-spoon', 'converge-evidence', 'clear-ada',
          ],
        },
      },
      dependencies: {
        'test-stated-time': [],
        'verify-delivery-route': ['test-stated-time'],
        'confirm-allotment-arrival': ['verify-delivery-route'],
        'check-key-access': ['confirm-allotment-arrival'],
        'rule-out-cutlery-transfer': ['check-key-access'],
        'close-access-route': ['rule-out-cutlery-transfer'],
        'trace-jam-cloth': ['close-access-route'],
        'test-table-change': ['trace-jam-cloth'],
        'measure-hinge-path': ['test-table-change'],
        'recover-spoon': ['measure-hinge-path'],
        'converge-evidence': ['confirm-allotment-arrival', 'close-access-route', 'recover-spoon'],
        'clear-ada': ['converge-evidence'],
      },
      endingIds: ['fair-reveal-long'],
    },
  ],
  endings: [
    {
      id: 'fair-reveal-long',
      conditions: {},
      text: ['The timing thread places Ada away, the access records rule out a carried spoon, and the jam marks with the tested rail recover the spoon from under the table. You return it, present the joined proof and ask for a fair ruling. The judges clear Ada.'],
    },
  ],
  solution: {
    steps: [
      {
        id: 'test-stated-time', placeId: 'records-office',
        conditions: { itemsHeld: ['accusation-card'], cluesRevealed: ['official-count'] },
        effects: [{ kind: 'unlock-exit', exitId: 'long-path-3-out' }],
      },
      {
        id: 'verify-delivery-route', placeId: 'bicycle-shed',
        conditions: {
          itemsHeld: ['accusation-card'], cluesRevealed: ['departure-record', 'cyclist-sighting'],
          stepsDone: ['test-stated-time'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'long-path-5-out' }],
      },
      {
        id: 'confirm-allotment-arrival', placeId: 'allotment-gate',
        conditions: {
          itemsHeld: ['accusation-card'], cluesRevealed: ['witness-docket', 'allotment-record'],
          stepsDone: ['verify-delivery-route'],
        },
        effects: [
          { kind: 'unlock-exit', exitId: 'long-path-8-out' },
          { kind: 'unlock-exit', exitId: 'long-path-9-out' },
        ],
      },
      {
        id: 'check-key-access', placeId: 'storage-office',
        conditions: {
          itemsHeld: ['key-register'], cluesRevealed: ['key-use'],
          stepsDone: ['confirm-allotment-arrival'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'long-path-11-out' }],
      },
      {
        id: 'rule-out-cutlery-transfer', placeId: 'serving-hatch',
        conditions: {
          itemsHeld: ['key-register'], cluesRevealed: ['transfer-slip', 'blank-transfer'],
          stepsDone: ['check-key-access'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'long-path-13-out' }],
      },
      {
        id: 'close-access-route', placeId: 'lock-cupboard',
        conditions: {
          itemsHeld: ['key-register'], cluesRevealed: ['access-map', 'lock-event'],
          stepsDone: ['rule-out-cutlery-transfer'],
        },
        effects: [
          { kind: 'unlock-exit', exitId: 'long-path-15-out' },
          { kind: 'unlock-exit', exitId: 'long-path-16-out' },
          { kind: 'unlock-exit', exitId: 'long-path-17-out' },
        ],
      },
      {
        id: 'trace-jam-cloth', placeId: 'drying-rack',
        conditions: {
          itemsHeld: ['jam-cloth'], cluesRevealed: ['jam-track'],
          stepsDone: ['close-access-route'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'long-path-19-out' }],
      },
      {
        id: 'test-table-change', placeId: 'equipment-yard',
        conditions: {
          itemsHeld: ['table-photograph'], cluesRevealed: ['tilt-change'],
          stepsDone: ['trace-jam-cloth'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'long-path-21-out' }],
      },
      {
        id: 'measure-hinge-path', placeId: 'hinge-bench',
        conditions: {
          itemsHeld: ['table-photograph'], cluesRevealed: ['hinge-gauge', 'hinge-measure'],
          stepsDone: ['test-table-change'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'long-path-22-out' }],
      },
      {
        id: 'recover-spoon', placeId: 'folding-table-bay',
        conditions: {
          itemsHeld: ['table-hook'], cluesRevealed: ['rail-gap'],
          stepsDone: ['measure-hinge-path'],
        },
        effects: [
          { kind: 'give-item', itemId: 'silver-spoon' },
          { kind: 'unlock-exit', exitId: 'long-path-24-out' },
        ],
      },
      {
        id: 'converge-evidence', placeId: 'evidence-room',
        conditions: {
          itemsHeld: ['evidence-folio'], cluesRevealed: ['three-thread-record'],
          stepsDone: ['confirm-allotment-arrival', 'close-access-route', 'recover-spoon'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'long-path-25-out' }],
      },
      {
        id: 'clear-ada', placeId: 'judging-table',
        conditions: { itemsHeld: ['silver-spoon'], stepsDone: ['converge-evidence'] },
        effects: [],
      },
    ],
    goal: {
      placeId: 'judging-table',
      conditions: {
        stepsDone: [
          'test-stated-time', 'verify-delivery-route', 'confirm-allotment-arrival',
          'check-key-access', 'rule-out-cutlery-transfer', 'close-access-route',
          'trace-jam-cloth', 'test-table-change', 'measure-hinge-path',
          'recover-spoon', 'converge-evidence', 'clear-ada',
        ],
      },
    },
  },
} as const satisfies ContentPack;

const longSettings: AdventureSettings = {
  seed: 0,
  length: 'long',
  genre: 'cosy-mystery',
  catalogueId: 'false-accusation-long',
};

const longWorld: AdventureWorld = {
  startPlaceId: longPack.startPlaceId,
  places: longPack.places.map(({ id }) => ({ id })),
  exits: longPack.exits,
  items: longPack.items.map(({ id, ...item }) =>
    'placeId' in item ? { id, placeId: item.placeId } : { id }),
  clues: longPack.clues.map(({ id, ...clue }) =>
    'placeId' in clue ? { id, placeId: clue.placeId } : { id }),
  solution: longPack.solution,
};

const falseAccusationLong: FixedAdventure = {
  id: 'false-accusation-long',
  shareWord: 'falseaccusationlong',
  settings: longSettings,
  pack: longPack,
  world: longWorld,
  plot: longPack.plots[0],
  proof: {
    facts: [
      { id: 'timing-disproved', claim: 'The official count happened after Ada left.', sourceStepId: 'test-stated-time' },
      { id: 'route-confirmed', claim: 'Ada’s receipt and Kit’s sighting put her away from the cake tent.', sourceStepId: 'verify-delivery-route' },
      { id: 'arrival-confirmed', claim: 'Ada reached the allotment gate with an empty basket.', sourceStepId: 'confirm-allotment-arrival' },
      { id: 'key-route-closed', claim: 'No pantry key was missing during the disputed interval.', sourceStepId: 'check-key-access' },
      { id: 'transfer-ruled-out', claim: 'No cutlery transfer moved the spoon through the pantry.', sourceStepId: 'rule-out-cutlery-transfer' },
      { id: 'access-route-closed', claim: 'The possible storage access route stayed closed.', sourceStepId: 'close-access-route' },
      { id: 'jam-route-proved', claim: 'The jam-marked cloth traces the spoon towards the table rail.', sourceStepId: 'trace-jam-cloth' },
      { id: 'table-change-proved', claim: 'The table changed angle after the photograph.', sourceStepId: 'test-table-change' },
      { id: 'hinge-path-proved', claim: 'The measured hinge could guide a spoon under the table.', sourceStepId: 'measure-hinge-path' },
      { id: 'spoon-recovered', claim: 'The player recovered the spoon from under the rail.', sourceStepId: 'recover-spoon' },
      { id: 'evidence-converged', claim: 'The timing, access and object trails support one explanation.', sourceStepId: 'converge-evidence' },
      { id: 'ada-cleared', claim: 'The player returned the spoon and explicitly asked the judges to clear Ada.', sourceStepId: 'clear-ada' },
    ],
    storyPurpose: {
      text: 'Clear Ada Quill of a false accusation and prove how the missing spoon ended up.',
      factIds: [
        'timing-disproved', 'route-confirmed', 'arrival-confirmed', 'key-route-closed',
        'transfer-ruled-out', 'access-route-closed', 'jam-route-proved', 'table-change-proved',
        'hinge-path-proved', 'spoon-recovered', 'evidence-converged', 'ada-cleared',
      ],
    },
    objective: {
      text: 'Test Mr Bramble’s accusation across the timing, access and table-movement evidence, recover the spoon and clear Ada Quill.',
      factIds: [
        'timing-disproved', 'route-confirmed', 'arrival-confirmed', 'key-route-closed',
        'transfer-ruled-out', 'access-route-closed', 'jam-route-proved', 'table-change-proved',
        'hinge-path-proved', 'spoon-recovered', 'evidence-converged', 'ada-cleared',
      ],
    },
    ending: linkEndingProof(
      'fair-reveal-long',
      'The timing thread places Ada away, the access records rule out a carried spoon, and the jam marks with the tested rail recover the spoon from under the table. You return it, present the joined proof and ask for a fair ruling. The judges clear Ada.',
      [
        'timing-disproved', 'route-confirmed', 'arrival-confirmed', 'key-route-closed',
        'transfer-ruled-out', 'access-route-closed', 'jam-route-proved', 'table-change-proved',
        'hinge-path-proved', 'spoon-recovered', 'evidence-converged', 'ada-cleared',
      ],
    ),
  },
};

/** The fixed false-accusation Adventures, authored separately for each length. */
export const falseAccusationAdventures: readonly FixedAdventure[] = [
  falseAccusationShort,
  falseAccusationMedium,
  falseAccusationLong,
];
