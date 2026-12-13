import type { AdventureSettings } from '../adventure-settings';
import type { AdventureWorld } from '../adventure-world';
import type { ContentPack } from './format';
import type { FixedAdventure } from '../fixed-adventures';
import { linkEndingProof } from '../adventure-proof';

const shortPlaces = [
  {
    id: 'village-green', name: 'Village green',
    description: ['Ada Quill waits beside the Accusation card and holds an empty basket while Mr Bramble’s claim is checked.'],
  },
  {
    id: 'cake-tent', name: 'Cake tent',
    description: ['Mr Bramble stands beside the marmalade display and repeats that Ada took the missing judging spoon.'],
    descriptionVariants: [
      {
        conditions: { stepsDone: ['hear-ada-first'] },
        text: ['Mr Bramble has the empty spoon holder in front of him, while Ada’s account keeps the room from settling on a culprit.'],
      },
      {
        conditions: { stepsDone: ['check-records-first'] },
        text: ['Mr Bramble has the empty spoon holder in front of him, but the written count is still being treated as the next witness.'],
      },
    ],
  },
  {
    id: 'records-desk', name: 'Records desk',
    description: ['Mrs Moss has pinned the signed handover count beside a clock that everyone agrees is correct.'],
  },
  {
    id: 'witness-bench', name: 'Witness bench',
    description: ['Kit, the delivery cyclist, sits beside a basket of folded route maps and checks the time on his receipt.'],
  },
  {
    id: 'wash-room', name: 'Wash room',
    description: ['Clean cloths hang on the drying rack. One has a curved red mark of jam and a small silver scrape.'],
  },
  {
    id: 'tool-cupboard', name: 'Tool cupboard',
    description: ['Table braces, spare pegs and a padded Table hook hang in neat rows.'],
  },
  {
    id: 'folding-table-bay', name: 'Folding-table bay',
    description: ['A loose rail has tipped behind the cake tent. A line of jam leads towards the narrow gap underneath.'],
  },
  {
    id: 'judging-table', name: 'Judging table',
    description: ['The judges have left space for the spoon and for anyone ready to explain what happened.'],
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
      description: ['The preserve helper holds an empty basket and waits for the accusation to be checked.'],
      motive: ['She wants a fair hearing instead of being judged because she left with a basket.'],
      conversations: [
        {
          id: 'accusation', label: 'The missing spoon', aliases: ['spoon', 'accusation'],
          response: ['I carried the empty baskets away at 10:10. Mr Bramble noticed the spoon later, so check when it was last counted.'],
        },
        {
          id: 'hear-first', label: 'Give Ada the first word', aliases: ['hear Ada first', 'listen to Ada'],
          choiceStepId: 'hear-ada-first',
          response: ['I will tell you what happened, but please keep checking the records even when my account makes sense.'],
        },
        {
          id: 'records-first', label: 'Check the records first', aliases: ['records first', 'written records'],
          choiceStepId: 'check-records-first',
          response: ['Start with the count and the route. My account should stand or fall beside them.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'hear-ada-first',
          summary: ['Ada asked for her account to be heard while the records were still checked.'],
        },
        {
          sourceStepId: 'check-records-first',
          summary: ['Ada asked for the written records to be checked beside her account.'],
        },
      ],
    },
    {
      id: 'bramble', name: 'Mr Bramble', placeId: 'cake-tent',
      description: ['The preserve judge stands beside the empty spoon holder and speaks as if the case is already settled.'],
      motive: ['He is embarrassed that the judging spoon vanished while he was in charge.'],
      conversations: [
        {
          id: 'claim', label: 'His claim', aliases: ['ada', 'spoon'],
          response: ['Take the Accusation card to the Records desk. The written times there will show whether my claim makes sense.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['hear-ada-first'] },
              text: ['Ada has given you an account. I still made the claim, so check the written times before anyone settles it.'],
            },
            {
              conditions: { stepsDone: ['check-records-first'] },
              text: ['Keep to the written times. I made the claim from the basket, not from a checked count.'],
            },
          ],
        },
        {
          id: 'explain-claim', label: 'Ask Bramble to explain his claim',
          aliases: ['explain the claim', 'why accuse Ada'], choiceStepId: 'explain-bramble-claim',
          response: ['I saw Ada leave with a basket and filled the gap with my suspicion. I should explain where the facts ended and my guess began.'],
        },
        {
          id: 'written-facts', label: 'Ask Bramble for the written facts',
          aliases: ['written facts', 'facts behind the claim'], choiceStepId: 'ask-bramble-for-facts',
          response: ['The only written fact is the later spoon count. The basket was my assumption, not a second record.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'explain-bramble-claim',
          summary: ['Mr Bramble said his accusation filled a gap with suspicion after Ada left with a basket.'],
        },
        {
          sourceStepId: 'ask-bramble-for-facts',
          summary: ['Mr Bramble said the later count was written fact and the basket was his assumption.'],
        },
      ],
    },
    {
      id: 'kit', name: 'Kit', placeId: 'witness-bench',
      description: ['The delivery cyclist checks his watch, then looks from his receipt to the folded route map.'],
      motive: ['He wants to explain what he saw without making the argument louder.'],
      conversations: [
        {
          id: 'timing', label: 'Ada’s route', aliases: ['ada', 'basket', 'time'],
          response: ['Ada passed me in the lane before the preserve table tipped. I saw the jam cloth move after she had gone.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['explain-bramble-claim'] },
              text: ['Mr Bramble has separated his guess from the records. Ada passed me before the table tipped, and I saw the jam cloth move later.'],
            },
            {
              conditions: { stepsDone: ['ask-bramble-for-facts'] },
              text: ['The written count and my sighting agree on the order: Ada passed first, and the jam cloth moved later.'],
            },
          ],
        },
        {
          id: 'include-ada', label: 'Include Ada in the ruling',
          aliases: ['include Ada', 'let Ada be heard'], choiceStepId: 'include-ada-in-ruling',
          response: ['Bring Ada into the explanation. She can hear how her route fits the count and table trail without becoming a suspect again.'],
        },
        {
          id: 'formal-ruling', label: 'Let the ruling stay formal',
          aliases: ['formal ruling', 'records only'], choiceStepId: 'keep-ruling-formal',
          response: ['Present the count and table trail in order. Keep the ruling calm and separate from any judgement about Ada’s character.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'include-ada-in-ruling',
          summary: ['Kit asked for Ada to hear how her route fitted the count and table trail.'],
        },
        {
          sourceStepId: 'keep-ruling-formal',
          summary: ['Kit asked for the count and table trail to be presented without judging Ada’s character.'],
        },
      ],
    },
    {
      id: 'moss', name: 'Mrs Moss', placeId: 'records-desk',
      description: ['The hall organiser points to the count sheet, keeping the signed record separate from the accusation.'],
      motive: ['She wants the judges to use the records rather than choose the loudest story.'],
      conversations: [
        {
          id: 'count', label: 'The signed count', aliases: ['spoon', 'time'],
          response: ['Use the Accusation card at this desk. The Late spoon count records the time the judges need.'],
        },
      ],
    },
  ],
  items: [
    {
      id: 'accusation-card', placeId: 'village-green', name: 'Accusation card',
      description: ['Mr Bramble’s note says Ada left at about 10:15 with a basket and must have taken the spoon.'],
      reading: ['Mr Bramble’s accusation: Ada left with a basket at about 10:15 and must have taken the spoon.'],
    },
    {
      id: 'jam-cloth', placeId: 'wash-room', name: 'Jam cloth',
      description: ['A cloth with a curved red mark and a thin silver scrape along one edge.'],
    },
    {
      id: 'table-hook', placeId: 'tool-cupboard', name: 'Table hook',
      description: ['A padded hook for lifting a loose folding-table rail safely.'],
    },
    {
      id: 'silver-spoon', name: 'Silver spoon',
      description: ['Mr Bramble’s silver judging spoon, still sticky with jam but not damaged.'],
    },
  ],
  clues: [
    {
      id: 'late-count', placeId: 'records-desk', name: 'Late spoon count',
      text: ['The signed handover sheet records the spoon at the cake tent at 10:28, thirteen minutes after Ada left.'],
    },
    {
      id: 'kit-sighting', placeId: 'witness-bench', name: 'Kit’s sighting',
      text: ['Kit saw the jam cloth slide towards the folding table after Ada had already left the lane.'],
      discoveryText: ['Kit saw an object slide towards the folding table after Ada had already left the lane.'],
    },
    {
      id: 'jam-trail', placeId: 'wash-room', name: 'Jam trail',
      text: ['The silver scrape and curved red mark point in the same direction as the tilted table rail.'],
    },
    {
      id: 'rail-mark', placeId: 'folding-table-bay', name: 'Rail mark',
      text: ['A spoon-shaped gap and fresh jam lie beneath the loose rail, with a silver glint inside.'],
    },
  ],
  puzzles: [
    {
      id: 'test-accusation', placeId: 'records-desk', family: 'compare-clues',
      prompt: ['Use the Accusation card to check the signed spoon count.'],
      completion: ['The times do not fit Mr Bramble’s claim: the spoon was still at the cake tent after Ada left.'],
    },
    {
      id: 'trace-spoon', placeId: 'wash-room', family: 'compare-clues',
      prompt: ['Use the Jam cloth to trace the spoon after Ada left.'],
      completion: ['The cloth and the sighting line up. The spoon slid towards the loose rail after Ada had gone.'],
    },
    {
      id: 'recover-spoon', placeId: 'folding-table-bay', family: 'use-item',
      prompt: ['Use the table hook to lift the loose rail and check the gap.'],
      completion: ['The rail lifts cleanly. Mr Bramble’s silver spoon slides free, still covered in jam.'],
    },
    {
      id: 'clear-ada', placeId: 'judging-table', family: 'use-item',
      prompt: ['Use the Silver spoon at the Judging table to present the evidence and ask for a ruling.'],
      completion: ['The judges compare the spoon with the signed count and clear Ada. The evidence shows she had already left when the spoon disappeared.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'false-accusation-short', name: 'The Marmalade Spoon Mix-Up',
      introduction: ['Mr Bramble has accused Ada Quill of stealing the preserve fair’s silver judging spoon. Ada says she left with an empty basket before it disappeared. Check his claim, find what happened to the spoon and take the evidence to the judges.'],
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
      endingIds: [
        'fair-reveal-short',
        'fair-reveal-short-voice',
        'fair-reveal-short-formal',
      ],
    },
  ],
  endings: [
    {
      id: 'fair-reveal-short',
      conditions: {},
      text: ['The signed count shows the spoon was still at the cake tent after Ada left. The jam marks lead under the loose table, where you recover it. With the spoon returned and the timing proved, the judges rule that Ada did not take it.'],
    },
    {
      id: 'fair-reveal-short-voice',
      conditions: { stepsDone: ['include-ada-in-ruling'] },
      text: [
        'The signed count shows the spoon was still at the cake tent after Ada left. The jam marks lead under the loose table, where you recover it. With the spoon returned and the timing proved, the judges rule that Ada did not take it.',
        ' Ada is thanked for helping check the accusation, and Mr Bramble is asked to hear the ruling with care.',
      ],
    },
    {
      id: 'fair-reveal-short-formal',
      conditions: { stepsDone: ['keep-ruling-formal'] },
      text: [
        'The signed count shows the spoon was still at the cake tent after Ada left. The jam marks lead under the loose table, where you recover it. With the spoon returned and the timing proved, the judges rule that Ada did not take it.',
        ' Ada receives the clear ruling in calm, direct terms, with the correction kept separate from blame.',
      ],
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
      {
        id: 'hear-ada-first', placeId: 'village-green',
        conditions: {}, effects: [], choiceId: 'ada-fairness',
      },
      {
        id: 'check-records-first', placeId: 'village-green',
        conditions: {}, effects: [], choiceId: 'ada-fairness',
      },
      {
        id: 'explain-bramble-claim', placeId: 'cake-tent',
        conditions: { choicesMade: ['ada-fairness'] },
        effects: [], choiceId: 'bramble-handling',
      },
      {
        id: 'ask-bramble-for-facts', placeId: 'cake-tent',
        conditions: { choicesMade: ['ada-fairness'] },
        effects: [], choiceId: 'bramble-handling',
      },
      {
        id: 'include-ada-in-ruling', placeId: 'witness-bench',
        conditions: {
          stepsDone: ['test-accusation'],
          choicesMade: ['ada-fairness', 'bramble-handling'],
        },
        effects: [], choiceId: 'ada-treatment',
      },
      {
        id: 'keep-ruling-formal', placeId: 'witness-bench',
        conditions: {
          stepsDone: ['test-accusation'],
          choicesMade: ['ada-fairness', 'bramble-handling'],
        },
        effects: [], choiceId: 'ada-treatment',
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
  shareWord: 'falseaccusation-short',
  settings: shortSettings,
  pack: shortPack,
  world: shortWorld,
  plot: shortPack.plots[0],
  proof: {
    facts: [
      {
        id: 'timing-disproved',
        claim: 'The spoon was still at the cake tent after Ada left.',
        sourceStepId: 'test-accusation',
      },
      {
        id: 'spoon-route',
        claim: 'The cloth, sighting and jam trail show that the spoon slid towards the loose table.',
        sourceStepId: 'trace-spoon',
      },
      {
        id: 'spoon-recovered',
        claim: 'You recovered the spoon from beneath the loose table.',
        sourceStepId: 'recover-spoon',
        entityRefs: [{ kind: 'place', id: 'cake-tent' }],
      },
      {
        id: 'ada-cleared',
        claim: 'You returned the spoon and gave the judges the evidence that cleared Ada.',
        sourceStepId: 'clear-ada',
      },
    ],
    consequenceFacts: [
      {
        id: 'ada-included',
        claim: 'Ada is thanked for helping check the accusation, and Mr Bramble is asked to hear the ruling with care.',
        sourceStepId: 'include-ada-in-ruling',
        entityRefs: [{ kind: 'character', id: 'ada' }, { kind: 'character', id: 'bramble' }],
      },
      {
        id: 'ada-formal-ruling',
        claim: 'Ada receives the clear ruling in calm, direct terms, with the correction kept separate from blame.',
        sourceStepId: 'keep-ruling-formal',
        entityRefs: [{ kind: 'character', id: 'ada' }],
      },
    ],
    storyPurpose: {
      text: 'Test the accusation against Ada, establish what happened to the spoon and give the judges enough evidence to rule fairly.',
      factIds: ['timing-disproved', 'spoon-route', 'spoon-recovered', 'ada-cleared'],
    },
    objective: {
      text: 'Check Mr Bramble’s claim, find out what happened to the spoon and give the judges enough proof to rule fairly.',
      factIds: ['timing-disproved', 'spoon-route', 'spoon-recovered', 'ada-cleared'],
    },
    ending: linkEndingProof(
      'fair-reveal-short',
      'The signed count shows the spoon was still at the cake tent after Ada left. The jam marks lead under the loose table, where you recover it. With the spoon returned and the timing proved, the judges rule that Ada did not take it.',
      ['timing-disproved', 'spoon-route', 'spoon-recovered', 'ada-cleared'],
    ),
    endingVariants: [
      linkEndingProof('fair-reveal-short-voice', [
        {
          prose: 'The signed count shows the spoon was still at the cake tent after Ada left. The jam marks lead under the loose table, where you recover it. With the spoon returned and the timing proved, the judges rule that Ada did not take it.',
          factIds: ['timing-disproved', 'spoon-route', 'spoon-recovered', 'ada-cleared'],
        },
        {
          prose: ' Ada is thanked for helping check the accusation, and Mr Bramble is asked to hear the ruling with care.',
          factIds: ['ada-included'],
        },
      ]),
      linkEndingProof('fair-reveal-short-formal', [
        {
          prose: 'The signed count shows the spoon was still at the cake tent after Ada left. The jam marks lead under the loose table, where you recover it. With the spoon returned and the timing proved, the judges rule that Ada did not take it.',
          factIds: ['timing-disproved', 'spoon-route', 'spoon-recovered', 'ada-cleared'],
        },
        {
          prose: ' Ada receives the clear ruling in calm, direct terms, with the correction kept separate from blame.',
          factIds: ['ada-formal-ruling'],
        },
      ]),
    ],
  },
};

const mediumPlaces = [
  {
    id: 'village-green', name: 'Village green',
    description: ['Ada Quill stands beside the Accusation card while Mr Bramble repeats his claim at the busy preserve fair.'],
  },
  {
    id: 'cake-tent', name: 'Cake tent',
    description: ['The judging spoon holder is empty. A nearby cake leans slightly to one side.'],
    descriptionVariants: [
      {
        conditions: { stepsDone: ['hear-ada-first'] },
        text: ['The judging spoon holder is empty. Ada’s account has kept her route open as a question instead of a settled answer.'],
      },
      {
        conditions: { stepsDone: ['check-records-first'] },
        text: ['The judging spoon holder is empty. Ada’s basket is set aside while the route and count are checked as separate records.'],
      },
    ],
  },
  {
    id: 'records-hall', name: 'Records hall',
    description: ['Mrs Moss has placed the signed spoon count beside the fair’s brass clock.'],
  },
  {
    id: 'clock-lane', name: 'Clock lane',
    description: ['A signed route slip hangs from the clock post in a folder marked “Please return”.'],
  },
  {
    id: 'bicycle-shed', name: 'Bicycle shed',
    description: ['Kit cleans a delivery bicycle beside a map showing Ada’s route to the allotments.'],
  },
  {
    id: 'kitchen-lane', name: 'Kitchen lane',
    description: ['This narrow lane links the judging area to the wash tent without passing the pantry.'],
  },
  {
    id: 'wash-tent', name: 'Wash tent',
    description: ['Clean cloths hang on hooks. One has a red curve and a shiny scrape along its edge.'],
  },
  {
    id: 'drying-rack', name: 'Drying rack',
    description: ['A streak of jam crosses the rack from table height, then curves towards the service lane.'],
  },
  {
    id: 'equipment-yard', name: 'Equipment yard',
    description: ['Folding tables sit around a chalk plan of the fair’s layout.'],
  },
  {
    id: 'hinge-bench', name: 'Hinge bench',
    description: ['Rowan, the table repairer, has marked each loose hinge with blue tape.'],
  },
  {
    id: 'tool-store', name: 'Tool store',
    description: ['A padded rail hook rests beneath a note that says “Lift, do not pull”.'],
  },
  {
    id: 'folding-table-bay', name: 'Folding-table bay',
    description: ['The cake tent’s table sits crooked, with jam leading in a thin line to a gap in the rail.'],
  },
  {
    id: 'pantry', name: 'Pantry',
    description: ['Each stored spoon has a numbered slot. There is no entry for the missing judging spoon.'],
  },
  {
    id: 'display-aisle', name: 'Display aisle',
    description: ['The display labels refer to the pantry list, but the judging spoon has no transfer entry.'],
  },
  {
    id: 'evidence-room', name: 'Evidence room',
    description: ['Mrs Moss has cleared a desk for the timing records and the table evidence. A chair waits for Ada.'],
  },
  {
    id: 'judging-table', name: 'Judging table',
    description: ['The judges are ready to hear a clear account backed by records and recovered evidence.'],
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
      description: ['Ada balances an empty basket on one knee and waits for someone to check Mr Bramble’s claim.'],
      motive: ['She wants her route checked properly so the fair can continue.'],
      conversations: [
        {
          id: 'route', label: 'Her route', aliases: ['clock lane', 'basket', 'spoon'],
          response: ['I left by the clock lane after the 10:10 basket run. The signed delivery record should show where I went next.'],
        },
        {
          id: 'hear-first', label: 'Give Ada the first word', aliases: ['hear Ada first', 'listen to Ada'],
          choiceStepId: 'hear-ada-first',
          response: ['Hear my route before you decide what the missing spoon means. I still want each record checked beside it.'],
        },
        {
          id: 'records-first', label: 'Check the records first', aliases: ['records first', 'written records'],
          choiceStepId: 'check-records-first',
          response: ['Follow the signed route and the table marks first. A calm account should never be treated as proof on its own.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'hear-ada-first',
          summary: ['Ada asked for her route to be heard before the missing spoon was explained.'],
        },
        {
          sourceStepId: 'check-records-first',
          summary: ['Ada asked for the signed route and table marks to be checked before judging her account.'],
        },
      ],
    },
    {
      id: 'bramble', name: 'Mr Bramble', placeId: 'cake-tent',
      description: ['The judge keeps returning to the empty holder instead of checking the records.'],
      motive: ['He is worried about losing the spoon on his watch and has blamed the first person who left.'],
      conversations: [
        {
          id: 'claim', label: 'Ada and the spoon', aliases: ['ada', 'spoon', 'claim'],
          response: ['Ada left with a basket at about 10:15. The spoon was gone when I looked again, so I believe she took it.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['hear-ada-first'] },
              text: ['Ada has explained her route. I put a basket and a missing spoon together, but that is not the same as proving she carried it.'],
            },
            {
              conditions: { stepsDone: ['check-records-first'] },
              text: ['My claim used the basket and a rough time. Check both against the route and spoon count.'],
            },
          ],
        },
        {
          id: 'explain-claim', label: 'Ask Bramble to explain his claim',
          aliases: ['explain the claim', 'why accuse Ada'], choiceStepId: 'explain-bramble-claim',
          response: ['I joined the missing spoon to Ada’s basket because I wanted an answer quickly. I need to mark that as my assumption, not part of the record.'],
        },
        {
          id: 'written-facts', label: 'Ask Bramble for the written facts',
          aliases: ['written facts', 'facts behind the claim'], choiceStepId: 'ask-bramble-for-facts',
          response: ['The count and route are written down. My statement about the basket was only an inference.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'explain-bramble-claim',
          summary: ['Mr Bramble said he joined the spoon and basket because he wanted a quick answer.'],
        },
        {
          sourceStepId: 'ask-bramble-for-facts',
          summary: ['Mr Bramble said the count and route were written facts, while the basket link was an inference.'],
        },
      ],
    },
    {
      id: 'moss', name: 'Mrs Moss', placeId: 'records-hall',
      description: ['The hall organiser has put the signed records in one tray and the disputed claim in another.'],
      motive: ['She wants the judges to compare the accusation with the official count.'],
      conversations: [
        {
          id: 'count', label: 'The official count', aliases: ['spoon', 'time'],
          response: ['Use the Accusation card here against the Official spoon count. Then follow the route record instead of relying on the accusation.'],
        },
      ],
    },
    {
      id: 'kit', name: 'Kit', placeId: 'bicycle-shed',
      description: ['The delivery cyclist holds out a route map with one blue line marked through it.'],
      motive: ['He can confirm where Ada went without relying on her own account.'],
      conversations: [
        {
          id: 'route', label: 'Ada’s delivery route', aliases: ['ada', 'time', 'receipt'],
          response: ['Ada passed the bicycle shed before the later spoon count. I recorded the time because she was collecting my signed delivery docket.'],
        },
      ],
    },
    {
      id: 'rowan', name: 'Rowan', placeId: 'hinge-bench',
      description: ['The table repairer has blue hinge tape in his pocket and the loose rail marked for testing.'],
      motive: ['He wants the table evidence to explain the movement without guessing who to blame.'],
      conversations: [
        {
          id: 'table', label: 'The loose table', aliases: ['hinge', 'rail', 'spoon'],
          response: ['The cake table tipped at one corner. A spoon could slide through the jam towards the loose rail without anyone carrying it.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['explain-bramble-claim'] },
              text: ['Bramble has named his quick assumption. That leaves the tipped table and rail to explain the spoon without guessing at a carrier.'],
            },
            {
              conditions: { stepsDone: ['ask-bramble-for-facts'] },
              text: ['The claim has no transfer record behind it. The tipped table and rail give a physical route that the marks can test.'],
            },
          ],
        },
        {
          id: 'include-ada-review', label: 'Give Ada a place in the review',
          aliases: ['include Ada', 'Ada in the review'], choiceStepId: 'give-ada-review-place',
          response: ['Invite Ada to hear the route and table checks together. Her account can be tested in the same open way as every record.'],
        },
        {
          id: 'formal-review', label: 'Keep the review formal',
          aliases: ['formal review', 'records only'], choiceStepId: 'keep-review-formal',
          response: ['Keep the ruling to the route, count and table checks. That gives Ada a clear answer without asking anyone to judge her manner.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'give-ada-review-place',
          summary: ['Rowan asked for Ada to hear the route and table checks together.'],
        },
        {
          sourceStepId: 'keep-review-formal',
          summary: ['Rowan asked for the ruling to stay with the route, count and table checks.'],
        },
      ],
    },
  ],
  items: [
    {
      id: 'accusation-card', placeId: 'village-green', name: 'Accusation card',
      description: ['Mr Bramble’s note says Ada left with a basket at about 10:15 and must have taken the spoon.'],
      reading: ['Mr Bramble’s accusation: Ada left with a basket at about 10:15 and must have taken the spoon.'],
    },
    {
      id: 'jam-cloth', placeId: 'wash-tent', name: 'Jam cloth',
      description: ['The cloth has a curved jam mark and a thin silver scrape, both pointing towards the tilted table.'],
    },
    {
      id: 'table-hook', placeId: 'tool-store', name: 'Table hook',
      description: ['A padded hook for lifting the loose table rail without bending it.'],
    },
    {
      id: 'silver-spoon', name: 'Silver spoon',
      description: ['Mr Bramble’s judging spoon, found beneath the rail and still marked with jam.'],
    },
    {
      id: 'pantry-sheet', placeId: 'pantry', name: 'Pantry sheet',
      description: ['The signed pantry sheet has no record of Mr Bramble’s spoon being moved there.'],
      reading: ['Pantry sheet: Mr Bramble’s spoon was not recorded as moved here.'],
    },
    {
      id: 'evidence-folio', placeId: 'evidence-room', name: 'Evidence folio',
      description: ['An empty folio with separate spaces for the timing records and the table evidence.'],
    },
  ],
  clues: [
    {
      id: 'official-count', placeId: 'records-hall', name: 'Official spoon count',
      text: ['The signed count confirms that the spoon was still at the display at 10:24, after Ada had left.'],
    },
    {
      id: 'departure-record', placeId: 'clock-lane', name: 'Departure record',
      text: ['Ada signed out at 10:12, and Kit countersigned the record.'],
    },
    {
      id: 'kit-sighting', placeId: 'bicycle-shed', name: 'Kit’s sighting',
      text: ['Kit saw Ada at the bicycle shed before 10:15, travelling away from the cake tent.'],
    },
    {
      id: 'jam-track', placeId: 'drying-rack', name: 'Jam track',
      text: ['The cloth’s jam curve matches a trail that ends at the loose table rail.'],
    },
    {
      id: 'rail-sketch', placeId: 'equipment-yard', name: 'Rail sketch',
      text: ['A measured drawing shows a narrow gap beneath the cake table’s loose rail.'],
    },
    {
      id: 'hinge-mark', placeId: 'hinge-bench', name: 'Hinge mark',
      text: ['The blue tape and rail sketch show how the tilted table could guide the spoon under the rail.'],
    },
    {
      id: 'rail-gap', placeId: 'folding-table-bay', name: 'Rail gap',
      text: ['A silver glint and a rim of jam are visible inside the spoon-shaped gap.'],
    },
    {
      id: 'blank-transfer', placeId: 'display-aisle', name: 'Blank transfer entry',
      text: ['The display log has no signed transfer sending the judging spoon to the pantry or to anyone else.'],
    },
    {
      id: 'joined-record', placeId: 'evidence-room', name: 'Joined record',
      text: ['The completed folio puts Ada’s route, the spoon count, the table marks and the missing transfer on one timeline.'],
    },
  ],
  puzzles: [
    {
      id: 'test-stated-time', placeId: 'records-hall', family: 'compare-clues',
      prompt: ['Use the Accusation card to check the official spoon count.'],
      completion: ['The timing does not fit Mr Bramble’s claim. The spoon was still on display after Ada left.'],
    },
    {
      id: 'verify-ada-route', placeId: 'bicycle-shed', family: 'compare-clues',
      prompt: ['Use the Accusation card to check Ada’s recorded route.'],
      completion: ['The record and witness put Ada on the clock lane, away from the cake tent.'],
    },
    {
      id: 'trace-jam', placeId: 'drying-rack', family: 'compare-clues',
      prompt: ['Use the Jam cloth to follow the trail on the drying rack.'],
      completion: ['The jam and silver scrape form a path from the wash area towards the folding table.'],
    },
    {
      id: 'test-table-theory', placeId: 'hinge-bench', family: 'compare-clues',
      prompt: ['Use the Jam cloth to test the table route.'],
      completion: ['The tilted rail could roll a spoon under the table without anyone carrying it away.'],
    },
    {
      id: 'recover-spoon', placeId: 'folding-table-bay', family: 'use-item',
      prompt: ['Use the table hook to lift the rail and check the gap.'],
      completion: ['The rail lifts just enough. The silver spoon slides out along the jam trail.'],
    },
    {
      id: 'rule-out-pantry', placeId: 'display-aisle', family: 'compare-clues',
      prompt: ['Use the Pantry sheet to check for a storage transfer.'],
      completion: ['No signed pantry transfer was made. The spoon did not travel through the storage route.'],
    },
    {
      id: 'assemble-case', placeId: 'evidence-room', family: 'compare-clues',
      prompt: ['Use the Evidence folio to assemble the timing and table evidence.'],
      completion: ['The two records agree: Ada left before the last count, and the spoon later slid under the table.'],
    },
    {
      id: 'clear-ada', placeId: 'judging-table', family: 'use-item',
      prompt: ['Use the Silver spoon at the Judging table to present the evidence and ask for a fair ruling.'],
      completion: ['You return the spoon and explain the evidence. The judges clear Ada because the timing and table records do not support Mr Bramble’s claim.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'false-accusation-medium', name: 'The Marmalade Spoon Mix-Up: Two Trails',
      introduction: ['Mr Bramble has accused Ada Quill of taking the judging spoon from the cake tent. Ada says she left by the clock lane, while the table and pantry records may tell a different story. Check the timing and the spoon’s route before the judges decide.'],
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
      endingIds: [
        'fair-reveal-medium',
        'fair-reveal-medium-voice',
        'fair-reveal-medium-formal',
      ],
    },
  ],
  endings: [
    {
      id: 'fair-reveal-medium',
      conditions: {},
      text: ['The signed route and later count show Ada had left before the spoon went missing. The cloth, loose rail and empty transfer records explain how it slipped under the table. You return the spoon and present both lines of proof; the judges clear Ada.'],
    },
    {
      id: 'fair-reveal-medium-voice',
      conditions: { stepsDone: ['give-ada-review-place'] },
      text: [
        'The signed route and later count show Ada had left before the spoon went missing. The cloth, loose rail and empty transfer records explain how it slipped under the table. You return the spoon and present both lines of proof; the judges clear Ada.',
        ' Ada is thanked for helping check the accusation, and the fair hears her route as part of the shared record.',
      ],
    },
    {
      id: 'fair-reveal-medium-formal',
      conditions: { stepsDone: ['keep-review-formal'] },
      text: [
        'The signed route and later count show Ada had left before the spoon went missing. The cloth, loose rail and empty transfer records explain how it slipped under the table. You return the spoon and present both lines of proof; the judges clear Ada.',
        ' Ada receives the clear ruling in calm, direct terms, with the route and table checks entered separately from blame.',
      ],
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
      {
        id: 'hear-ada-first', placeId: 'village-green',
        conditions: {}, effects: [], choiceId: 'ada-fairness',
      },
      {
        id: 'check-records-first', placeId: 'village-green',
        conditions: {}, effects: [], choiceId: 'ada-fairness',
      },
      {
        id: 'explain-bramble-claim', placeId: 'cake-tent',
        conditions: { choicesMade: ['ada-fairness'] },
        effects: [], choiceId: 'bramble-handling',
      },
      {
        id: 'ask-bramble-for-facts', placeId: 'cake-tent',
        conditions: { choicesMade: ['ada-fairness'] },
        effects: [], choiceId: 'bramble-handling',
      },
      {
        id: 'give-ada-review-place', placeId: 'hinge-bench',
        conditions: {
          stepsDone: ['test-table-theory'],
          choicesMade: ['ada-fairness', 'bramble-handling'],
        },
        effects: [], choiceId: 'ada-treatment',
      },
      {
        id: 'keep-review-formal', placeId: 'hinge-bench',
        conditions: {
          stepsDone: ['test-table-theory'],
          choicesMade: ['ada-fairness', 'bramble-handling'],
        },
        effects: [], choiceId: 'ada-treatment',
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
  shareWord: 'falseaccusation-medium',
  settings: mediumSettings,
  pack: mediumPack,
  world: mediumWorld,
  plot: mediumPack.plots[0],
  proof: {
    facts: [
      { id: 'time-contradicted', claim: 'The spoon was counted after Ada left.', sourceStepId: 'test-stated-time' },
      { id: 'route-verified', claim: 'The signed route and witness place Ada away from the cake tent.', sourceStepId: 'verify-ada-route' },
      { id: 'jam-trail-proved', claim: 'The marked cloth follows a path towards the table.', sourceStepId: 'trace-jam' },
      { id: 'table-moved-spoon', claim: 'The loose rail could move the spoon under the table without anyone carrying it.', sourceStepId: 'test-table-theory' },
      { id: 'spoon-recovered', claim: 'You recovered the spoon from the rail gap.', sourceStepId: 'recover-spoon' },
      { id: 'pantry-route-ruled-out', claim: 'No recorded pantry transfer moved the spoon.', sourceStepId: 'rule-out-pantry' },
      { id: 'threads-converged', claim: 'The timing and table records support the same explanation.', sourceStepId: 'assemble-case' },
      { id: 'ada-cleared', claim: 'You returned the spoon and asked the judges to clear Ada.', sourceStepId: 'clear-ada' },
    ],
    consequenceFacts: [
      {
        id: 'ada-included',
        claim: 'Ada is thanked for helping check the accusation, and the fair hears her route as part of the shared record.',
        sourceStepId: 'give-ada-review-place',
        entityRefs: [{ kind: 'character', id: 'ada' }],
      },
      {
        id: 'ada-formal-ruling',
        claim: 'Ada receives the clear ruling in calm, direct terms, with the route and table checks entered separately from blame.',
        sourceStepId: 'keep-review-formal',
        entityRefs: [{ kind: 'character', id: 'ada' }],
      },
    ],
    storyPurpose: {
      text: 'Test the accusation against Ada, establish what happened to the spoon and give the judges enough evidence to rule fairly.',
      factIds: [
        'time-contradicted', 'route-verified', 'jam-trail-proved', 'table-moved-spoon',
        'spoon-recovered', 'pantry-route-ruled-out', 'threads-converged', 'ada-cleared',
      ],
    },
    objective: {
      text: 'Check Ada’s route and how the spoon left the display, recover it, and give the judges enough evidence for a fair ruling.',
      factIds: [
        'time-contradicted', 'route-verified', 'jam-trail-proved', 'table-moved-spoon',
        'spoon-recovered', 'pantry-route-ruled-out', 'threads-converged', 'ada-cleared',
      ],
    },
    ending: linkEndingProof(
      'fair-reveal-medium',
      'The signed route and later count show Ada had left before the spoon went missing. The cloth, loose rail and empty transfer records explain how it slipped under the table. You return the spoon and present both lines of proof; the judges clear Ada.',
      [
        'time-contradicted', 'route-verified', 'jam-trail-proved', 'table-moved-spoon',
        'spoon-recovered', 'pantry-route-ruled-out', 'threads-converged', 'ada-cleared',
      ],
    ),
    endingVariants: [
      linkEndingProof('fair-reveal-medium-voice', [
        {
          prose: 'The signed route and later count show Ada had left before the spoon went missing. The cloth, loose rail and empty transfer records explain how it slipped under the table. You return the spoon and present both lines of proof; the judges clear Ada.',
          factIds: [
            'time-contradicted', 'route-verified', 'jam-trail-proved', 'table-moved-spoon',
            'spoon-recovered', 'pantry-route-ruled-out', 'threads-converged', 'ada-cleared',
          ],
        },
        {
          prose: ' Ada is thanked for helping check the accusation, and the fair hears her route as part of the shared record.',
          factIds: ['ada-included'],
        },
      ]),
      linkEndingProof('fair-reveal-medium-formal', [
        {
          prose: 'The signed route and later count show Ada had left before the spoon went missing. The cloth, loose rail and empty transfer records explain how it slipped under the table. You return the spoon and present both lines of proof; the judges clear Ada.',
          factIds: [
            'time-contradicted', 'route-verified', 'jam-trail-proved', 'table-moved-spoon',
            'spoon-recovered', 'pantry-route-ruled-out', 'threads-converged', 'ada-cleared',
          ],
        },
        {
          prose: ' Ada receives the clear ruling in calm, direct terms, with the route and table checks entered separately from blame.',
          factIds: ['ada-formal-ruling'],
        },
      ]),
    ],
  },
};

const longPlaces = [
  {
    id: 'village-green', name: 'Village green',
    description: ['Ada Quill waits beside the Accusation card while the preserve fair continues and Mr Bramble’s claim is checked.'],
  },
  {
    id: 'cake-tent', name: 'Cake tent',
    description: ['Mr Bramble stands beside the empty spoon holder and insists that Ada took it.'],
    descriptionVariants: [
      {
        conditions: { stepsDone: ['hear-ada-first'] },
        text: ['Mr Bramble stands beside the empty spoon holder while Ada’s full account remains one question in the three-part check.'],
      },
      {
        conditions: { stepsDone: ['check-records-first'] },
        text: ['Mr Bramble stands beside the empty spoon holder. Ada’s route, the storage access and the table marks are still separate lines to prove.'],
      },
    ],
  },
  {
    id: 'records-office', name: 'Records office',
    description: ['Mrs Moss has placed the official count, Ada’s rota and Mr Bramble’s claim on three separate clipboards.'],
  },
  {
    id: 'clock-lane', name: 'Clock lane',
    description: ['A brass clock stands beside the signed route slips near the fair gate.'],
  },
  {
    id: 'bicycle-shed', name: 'Bicycle shed',
    description: ['Kit has drawn Ada’s delivery route in blue pencil across the shed map.'],
  },
  {
    id: 'witness-bench', name: 'Witness bench',
    description: ['Two witnesses have written separate accounts of who passed before the argument started.'],
  },
  {
    id: 'route-map-kiosk', name: 'Route map kiosk',
    description: ['The clock lane continues from here towards the allotments, well away from the cake tent.'],
  },
  {
    id: 'allotment-gate', name: 'Allotment gate',
    description: ['The gate book records when Ada arrived and notes that she carried an empty basket.'],
  },
  {
    id: 'pantry', name: 'Pantry',
    description: ['Mrs Moss’s numbered key board makes every pantry key easy to trace.'],
  },
  {
    id: 'storage-office', name: 'Storage office',
    description: ['The storage ledger separates the open judging display from the locked pantry route.'],
  },
  {
    id: 'cutlery-cabinet', name: 'Cutlery cabinet',
    description: ['Stored spoons sit in numbered slots. The judging spoon has no slot because it was never recorded here.'],
  },
  {
    id: 'serving-hatch', name: 'Serving hatch',
    description: ['A signed transfer sheet hangs beside the hatch used for ordinary cutlery.'],
  },
  {
    id: 'access-ledger-room', name: 'Access ledger room',
    description: ['A route plan shows every place a pantry key can open, with each return time beside it.'],
  },
  {
    id: 'lock-cupboard', name: 'Lock cupboard',
    description: ['The cupboard’s lock log shows whether anyone opened a route through the pantry.'],
  },
  {
    id: 'cleaning-alcove', name: 'Cleaning alcove',
    description: ['Clean pans and a dry floor offer no sign that a spoon crossed this storage route.'],
  },
  {
    id: 'wash-tent', name: 'Wash tent',
    description: ['A jam-marked cloth lies beside the service exit from the cake tent.'],
  },
  {
    id: 'drying-rack', name: 'Drying rack',
    description: ['A red trail and a silver scrape cross the floor from the rack towards the display area.'],
  },
  {
    id: 'display-aisle', name: 'Display aisle',
    description: ['A photograph of the fair setup shows the cake table level before the later spoon count.'],
  },
  {
    id: 'equipment-yard', name: 'Equipment yard',
    description: ['Rowan has recreated the table’s tilt with two blocks so it can be tested instead of guessed at.'],
  },
  {
    id: 'hinge-bench', name: 'Hinge bench',
    description: ['A marked hinge board makes the change in the table’s angle easy to measure.'],
  },
  {
    id: 'tool-store', name: 'Tool store',
    description: ['A padded rail hook sits beneath a sign that says “Lift the rail gently”.'],
  },
  {
    id: 'folding-table-bay', name: 'Folding-table bay',
    description: ['The loose rail is tilted at the angle shown by the photograph and hinge measurements.'],
  },
  {
    id: 'evidence-room', name: 'Evidence room',
    description: ['A folio has three spaces for Ada’s movements, the storage records and the table evidence.'],
  },
  {
    id: 'judging-table', name: 'Judging table',
    description: ['Mr Bramble, Ada and the judges are ready for a clear ruling backed by the records.'],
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
      description: ['Ada keeps an empty basket beside her and asks for the records to be checked before anyone decides.'],
      motive: ['She wants the judges to test the accusation instead of treating it as settled.'],
      conversations: [
        {
          id: 'claim', label: 'Her account', aliases: ['route', 'spoon', 'accusation'],
          response: ['I took one empty basket to the allotment gate. Check my signed route, the storage access and what happened to the table afterwards.'],
        },
        {
          id: 'hear-first', label: 'Give Ada the first word', aliases: ['hear Ada first', 'listen to Ada'],
          choiceStepId: 'hear-ada-first',
          response: ['Let me set out the route, then check it as carefully as the storage and table records. I want the whole case tested, not a faster guess.'],
        },
        {
          id: 'records-first', label: 'Check the records first', aliases: ['records first', 'written records'],
          choiceStepId: 'check-records-first',
          response: ['Keep the three records separate at first: route, storage access and table movement. I will stand beside those checks, not replace them.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'hear-ada-first',
          summary: ['Ada asked for the whole route, storage and table case to be tested after she gave her account.'],
        },
        {
          sourceStepId: 'check-records-first',
          summary: ['Ada asked for the route, storage and table records to be checked as three separate threads.'],
        },
      ],
    },
    {
      id: 'bramble', name: 'Mr Bramble', placeId: 'cake-tent',
      description: ['The judge repeats the accusation whenever anyone asks for the records that support it.'],
      motive: ['He wants the missing spoon explained, but he has leaned on Ada’s nearby basket instead of checking the records.'],
      conversations: [
        {
          id: 'claim', label: 'His accusation', aliases: ['ada', 'spoon', 'timing'],
          response: ['Ada left with a basket around the time I noticed the spoon was missing. If the records disagree, show me what they prove.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['hear-ada-first'] },
              text: ['Ada has described one route. My accusation tied that route to a missing spoon without checking the storage or table records.'],
            },
            {
              conditions: { stepsDone: ['check-records-first'] },
              text: ['My basket claim is not a record. Test the route, access and table movement before treating it as evidence.'],
            },
          ],
        },
        {
          id: 'explain-claim', label: 'Ask Bramble to explain his claim',
          aliases: ['explain the claim', 'why accuse Ada'], choiceStepId: 'explain-bramble-claim',
          response: ['I wanted one visible person to explain an unexplained gap. I skipped over the other routes the spoon might have taken, and that was not fair.'],
        },
        {
          id: 'written-facts', label: 'Ask Bramble for the written facts',
          aliases: ['written facts', 'facts behind the claim'], choiceStepId: 'ask-bramble-for-facts',
          response: ['The written case begins with the later count. The basket and my timing are observations, not proof that Ada carried the spoon.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'explain-bramble-claim',
          summary: ['Mr Bramble said he chose a visible explanation before checking the other routes.'],
        },
        {
          sourceStepId: 'ask-bramble-for-facts',
          summary: ['Mr Bramble said the later count was a written fact, not his observation of Ada’s basket.'],
        },
      ],
    },
    {
      id: 'moss', name: 'Mrs Moss', placeId: 'records-office',
      description: ['The hall organiser has prepared three clipboards for the different parts of the case.'],
      motive: ['She wants the timing, storage access and table evidence checked separately.'],
      conversations: [
        {
          id: 'threads', label: 'The three records', aliases: ['count', 'evidence'],
          response: ['Start with the Official spoon count, then follow Ada’s route, the storage records and the table marks as three separate checks.'],
        },
      ],
    },
    {
      id: 'kit', name: 'Kit', placeId: 'bicycle-shed',
      description: ['The delivery cyclist checks a blue route line against the time on his receipt.'],
      motive: ['He can confirm where Ada went without relying on her own account.'],
      conversations: [
        {
          id: 'route', label: 'Ada’s route', aliases: ['ada', 'receipt', 'time'],
          response: ['Use the Accusation card with the Departure record and Cyclist sighting. Together they place Ada away from the cake tent before the later count.'],
        },
      ],
    },
    {
      id: 'iona', name: 'Iona', placeId: 'storage-office',
      description: ['The storekeeper holds the key ledger open to the fair’s access page.'],
      motive: ['She wants to check whether anyone could have carried the spoon through the pantry.'],
      conversations: [
        {
          id: 'keys', label: 'The pantry keys', aliases: ['storage', 'access'],
          response: ['Use the Key register with the Key use record. If no key went missing, follow the storage route rather than guessing that someone used it.'],
        },
      ],
    },
    {
      id: 'rowan', name: 'Rowan', placeId: 'hinge-bench',
      description: ['The table repairer has measured the tilt twice and written down the same result.'],
      motive: ['He wants the spoon’s movement explained from the table evidence rather than by assumption.'],
      conversations: [
        {
          id: 'angle', label: 'The measured table', aliases: ['rail', 'hinge', 'spoon'],
          response: ['Use the Table photograph with the Hinge gauge and Hinge measure. They show whether the rail could guide a spoon under the table.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['explain-bramble-claim'] },
              text: ['Bramble has admitted that his visible-person answer skipped the table route. These measurements can now test that route on its own.'],
            },
            {
              conditions: { stepsDone: ['ask-bramble-for-facts'] },
              text: ['The basket was observation, not written proof. The photograph and hinge measures give this route a checkable form.'],
            },
          ],
        },
        {
          id: 'ada-present', label: 'Let Ada help present the evidence',
          aliases: ['Ada presents', 'include Ada'], choiceStepId: 'let-ada-present',
          response: ['Ask Ada to present her route beside the storage and table records. All three threads still have to stand on the measurements, not on trust alone.'],
        },
        {
          id: 'records-speak', label: 'Let the records speak',
          aliases: ['records speak', 'keep it formal'], choiceStepId: 'let-records-speak',
          response: ['Present the three threads in the record order. That lets Ada hear a complete ruling without making the moment depend on her manner.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'let-ada-present',
          summary: ['Rowan asked for Ada to present her route beside the tested storage and table records.'],
        },
        {
          sourceStepId: 'let-records-speak',
          summary: ['Rowan asked for the three threads to be presented in record order.'],
        },
      ],
    },
  ],
  items: [
    {
      id: 'accusation-card', placeId: 'village-green', name: 'Accusation card',
      description: ['Mr Bramble’s note says Ada left the cake tent with a basket near the time the spoon went missing.'],
      reading: ['Mr Bramble’s note: Ada left the cake tent with a basket near the time the spoon went missing.'],
    },
    {
      id: 'key-register', placeId: 'pantry', name: 'Key register',
      description: ['The numbered pantry register records every key issued and returned.'],
      reading: ['The numbered register lists every pantry key issued and returned.'],
    },
    {
      id: 'jam-cloth', placeId: 'wash-tent', name: 'Jam cloth',
      description: ['The cloth has a curved jam mark and a small silver scrape pointing towards the display.'],
    },
    {
      id: 'table-photograph', placeId: 'display-aisle', name: 'Table photograph',
      description: ['The fair photograph shows the cake table level before the later judging count.'],
    },
    {
      id: 'table-hook', placeId: 'tool-store', name: 'Table hook',
      description: ['A padded hook for lifting the loose rail without damaging the table.'],
    },
    {
      id: 'silver-spoon', name: 'Silver spoon',
      description: ['Mr Bramble’s jam-stained judging spoon, recovered from the gap inside the table rail.'],
    },
    {
      id: 'evidence-folio', placeId: 'evidence-room', name: 'Evidence folio',
      description: ['A folio with three sections for Ada’s movements, the storage access and the table evidence.'],
    },
  ],
  clues: [
    {
      id: 'official-count', placeId: 'records-office', name: 'Official spoon count',
      text: ['The signed count places the spoon at the display twelve minutes after Ada’s recorded departure.'],
    },
    {
      id: 'departure-record', placeId: 'clock-lane', name: 'Departure record',
      text: ['Ada’s signed route slip shows that she left the cake tent before the later spoon count.'],
    },
    {
      id: 'witness-docket', placeId: 'witness-bench', name: 'Witness docket',
      text: ['Two witnesses independently record Ada reaching the allotment route with an empty basket.'],
    },
    {
      id: 'cyclist-sighting', placeId: 'bicycle-shed', name: 'Cyclist sighting',
      text: ['Kit saw Ada ride away from the cake tent at the time written on her receipt.'],
    },
    {
      id: 'allotment-record', placeId: 'allotment-gate', name: 'Allotment record',
      text: ['The gate log confirms that Ada arrived with an empty basket before Mr Bramble raised the accusation.'],
    },
    {
      id: 'transfer-slip', placeId: 'cutlery-cabinet', name: 'Transfer slip',
      text: ['The cutlery transfer sheet has no entry for the missing silver judging spoon.'],
    },
    {
      id: 'access-map', placeId: 'access-ledger-room', name: 'Access map',
      text: ['The plan shows every cupboard and hatch a person could reach with a pantry key.'],
    },
    {
      id: 'key-use', placeId: 'storage-office', name: 'Key use',
      text: ['No pantry key was missing during the time covered by Mr Bramble’s claim.'],
    },
    {
      id: 'blank-transfer', placeId: 'serving-hatch', name: 'Blank transfer',
      text: ['The serving log has no signed transfer that could send the judging spoon through the pantry.'],
    },
    {
      id: 'lock-event', placeId: 'lock-cupboard', name: 'Lock event',
      text: ['The cupboard stayed locked throughout the relevant period. No carried spoon crossed that route.'],
    },
    {
      id: 'jam-track', placeId: 'drying-rack', name: 'Jam track',
      text: ['The cloth’s curved jam mark and silver scrape match a trail leading towards the table rail.'],
    },
    {
      id: 'tilt-change', placeId: 'equipment-yard', name: 'Tilt change',
      text: ['The tabletop changed from level to a slope, creating a path towards the rail.'],
    },
    {
      id: 'hinge-gauge', placeId: 'hinge-bench', name: 'Hinge gauge',
      text: ['The wooden gauge marks the angle the table rail reached after the photograph was taken.'],
    },
    {
      id: 'hinge-measure', placeId: 'hinge-bench', name: 'Hinge measure',
      text: ['The measured hinge matches the later angle, and the slope would roll a round spoon into the rail gap.'],
      discoveryText: ['The measured hinge matches the later angle and shows how a round spoon could roll.'],
    },
    {
      id: 'rail-gap', placeId: 'folding-table-bay', name: 'Rail gap',
      text: ['A silver glint and a rim of jam are visible inside the loose rail.'],
    },
    {
      id: 'three-thread-record', placeId: 'evidence-room', name: 'Three-thread record',
      text: ['The completed record joins Ada’s route, the checked storage access and the tested table movement.'],
    },
  ],
  puzzles: [
    {
      id: 'test-stated-time', placeId: 'records-office', family: 'compare-clues',
      prompt: ['Use the Accusation card to check the official spoon count.'],
      completion: ['The later count happened after Ada left, so the timing in Mr Bramble’s accusation does not hold up.'],
    },
    {
      id: 'verify-delivery-route', placeId: 'bicycle-shed', family: 'compare-clues',
      prompt: ['Use the Accusation card to check Ada’s delivery route.'],
      completion: ['The signed record and Kit’s account put Ada away from the cake tent.'],
    },
    {
      id: 'confirm-allotment-arrival', placeId: 'allotment-gate', family: 'compare-clues',
      prompt: ['Use the Accusation card to confirm Ada’s arrival.'],
      completion: ['Two witnesses and the gate record place Ada at the allotments with an empty basket.'],
    },
    {
      id: 'check-key-access', placeId: 'storage-office', family: 'compare-clues',
      prompt: ['Use the Key register to check storage access.'],
      completion: ['No pantry key was missing during the relevant time, so that route was not open for a carried spoon.'],
    },
    {
      id: 'rule-out-cutlery-transfer', placeId: 'serving-hatch', family: 'compare-clues',
      prompt: ['Use the Key register to check the serving transfer records.'],
      completion: ['No signed transfer moved the spoon through the serving hatch or pantry.'],
    },
    {
      id: 'close-access-route', placeId: 'lock-cupboard', family: 'compare-clues',
      prompt: ['Use the Key register to close the pantry route.'],
      completion: ['Every pantry path stayed closed while the spoon was missing. A person could not have carried it through that route.'],
    },
    {
      id: 'trace-jam-cloth', placeId: 'drying-rack', family: 'compare-clues',
      prompt: ['Use the Jam cloth to follow the spoon’s trail.'],
      completion: ['The silver scrape and jam curve follow one continuous trail towards the table rail.'],
    },
    {
      id: 'test-table-change', placeId: 'equipment-yard', family: 'compare-clues',
      prompt: ['Use the Table photograph to check the table’s changed angle.'],
      completion: ['The table changed angle after the photograph was taken, creating the slope shown by the marks.'],
    },
    {
      id: 'measure-hinge-path', placeId: 'hinge-bench', family: 'compare-clues',
      prompt: ['Use the Table photograph to measure the spoon’s path.'],
      completion: ['The measured rail angle would guide a round spoon under the table without anyone carrying it.'],
    },
    {
      id: 'recover-spoon', placeId: 'folding-table-bay', family: 'use-item',
      prompt: ['Use the table hook to lift the rail at the measured point.'],
      completion: ['The hook lifts the rail. Mr Bramble’s spoon slides out along the jam mark.'],
    },
    {
      id: 'converge-evidence', placeId: 'evidence-room', family: 'compare-clues',
      prompt: ['Use the Evidence folio to assemble all three lines of evidence.'],
      completion: ['All three records agree: Ada left, the storage route stayed closed and the table moved the spoon.'],
    },
    {
      id: 'clear-ada', placeId: 'judging-table', family: 'use-item',
      prompt: ['Use the Silver spoon at the Judging table to present all three lines of evidence and ask for a ruling.'],
      completion: ['You return the spoon and ask for a ruling. The judges clear Ada because all three lines of evidence contradict Mr Bramble’s accusation.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'false-accusation-long', name: 'The Marmalade Spoon Mix-Up: Three Threads',
      introduction: ['Mr Bramble has accused Ada Quill of taking the preserve fair’s silver judging spoon. To test the claim, follow three separate lines of evidence: where Ada went, whether the storage routes stayed closed, and what happened to the cake table.'],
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
      endingIds: [
        'fair-reveal-long',
        'fair-reveal-long-voice',
        'fair-reveal-long-formal',
      ],
    },
  ],
  endings: [
    {
      id: 'fair-reveal-long',
      conditions: {},
      text: ['Ada’s signed route puts her away before the last count. The access records show no spoon crossed a storage route, and the jam marks and measured rail show it slipped under the table. You return the spoon and the judges clear Ada.'],
    },
    {
      id: 'fair-reveal-long-voice',
      conditions: { stepsDone: ['let-ada-present'] },
      text: [
        'Ada’s signed route puts her away before the last count. The access records show no spoon crossed a storage route, and the jam marks and measured rail show it slipped under the table. You return the spoon and the judges clear Ada.',
        ' Ada is thanked for helping check the accusation, and her tested route is placed beside the storage and table records in the final account.',
      ],
    },
    {
      id: 'fair-reveal-long-formal',
      conditions: { stepsDone: ['let-records-speak'] },
      text: [
        'Ada’s signed route puts her away before the last count. The access records show no spoon crossed a storage route, and the jam marks and measured rail show it slipped under the table. You return the spoon and the judges clear Ada.',
        ' Ada receives the clear ruling in calm, direct terms, with each of the three records entered before any judgement about blame.',
      ],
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
      {
        id: 'hear-ada-first', placeId: 'village-green',
        conditions: {}, effects: [], choiceId: 'ada-fairness',
      },
      {
        id: 'check-records-first', placeId: 'village-green',
        conditions: {}, effects: [], choiceId: 'ada-fairness',
      },
      {
        id: 'explain-bramble-claim', placeId: 'cake-tent',
        conditions: { choicesMade: ['ada-fairness'] },
        effects: [], choiceId: 'bramble-handling',
      },
      {
        id: 'ask-bramble-for-facts', placeId: 'cake-tent',
        conditions: { choicesMade: ['ada-fairness'] },
        effects: [], choiceId: 'bramble-handling',
      },
      {
        id: 'let-ada-present', placeId: 'hinge-bench',
        conditions: {
          stepsDone: ['measure-hinge-path'],
          choicesMade: ['ada-fairness', 'bramble-handling'],
        },
        effects: [], choiceId: 'ada-treatment',
      },
      {
        id: 'let-records-speak', placeId: 'hinge-bench',
        conditions: {
          stepsDone: ['measure-hinge-path'],
          choicesMade: ['ada-fairness', 'bramble-handling'],
        },
        effects: [], choiceId: 'ada-treatment',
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
  shareWord: 'falseaccusation-long',
  settings: longSettings,
  pack: longPack,
  world: longWorld,
  plot: longPack.plots[0],
  proof: {
    facts: [
      { id: 'timing-disproved', claim: 'The official count happened after Ada left.', sourceStepId: 'test-stated-time' },
      { id: 'route-confirmed', claim: 'The departure record and Kit’s sighting put Ada away from the cake tent.', sourceStepId: 'verify-delivery-route' },
      { id: 'arrival-confirmed', claim: 'Ada reached the allotment gate with an empty basket.', sourceStepId: 'confirm-allotment-arrival' },
      { id: 'key-route-closed', claim: 'No pantry key was missing during the disputed interval.', sourceStepId: 'check-key-access' },
      { id: 'transfer-ruled-out', claim: 'No cutlery transfer moved the spoon through the pantry.', sourceStepId: 'rule-out-cutlery-transfer' },
      { id: 'access-route-closed', claim: 'The possible storage access route stayed closed.', sourceStepId: 'close-access-route' },
      { id: 'jam-route-proved', claim: 'The jam-marked cloth traces the spoon towards the table rail.', sourceStepId: 'trace-jam-cloth' },
      { id: 'table-change-proved', claim: 'The table changed angle after the photograph.', sourceStepId: 'test-table-change' },
      { id: 'hinge-path-proved', claim: 'The measured hinge could guide a spoon under the table.', sourceStepId: 'measure-hinge-path' },
      { id: 'spoon-recovered', claim: 'You recovered the spoon from under the rail.', sourceStepId: 'recover-spoon' },
      { id: 'evidence-converged', claim: 'Ada’s route, the storage records and the table evidence support one explanation.', sourceStepId: 'converge-evidence' },
      { id: 'ada-cleared', claim: 'You returned the spoon and gave the judges the evidence that cleared Ada.', sourceStepId: 'clear-ada' },
    ],
    consequenceFacts: [
      {
        id: 'ada-included',
        claim: 'Ada is thanked for helping check the accusation, and her tested route is placed beside the storage and table records in the final account.',
        sourceStepId: 'let-ada-present',
        entityRefs: [{ kind: 'character', id: 'ada' }],
      },
      {
        id: 'ada-formal-ruling',
        claim: 'Ada receives the clear ruling in calm, direct terms, with each of the three records entered before any judgement about blame.',
        sourceStepId: 'let-records-speak',
        entityRefs: [{ kind: 'character', id: 'ada' }],
      },
    ],
    storyPurpose: {
      text: 'Test the accusation against Ada, establish what happened to the spoon and give the judges enough evidence to rule fairly.',
      factIds: [
        'timing-disproved', 'route-confirmed', 'arrival-confirmed', 'key-route-closed',
        'transfer-ruled-out', 'access-route-closed', 'jam-route-proved', 'table-change-proved',
        'hinge-path-proved', 'spoon-recovered', 'evidence-converged', 'ada-cleared',
      ],
    },
    objective: {
      text: 'Check Ada’s movements, the storage routes and the table marks, recover the spoon, and give the judges enough evidence for a fair ruling.',
      factIds: [
        'timing-disproved', 'route-confirmed', 'arrival-confirmed', 'key-route-closed',
        'transfer-ruled-out', 'access-route-closed', 'jam-route-proved', 'table-change-proved',
        'hinge-path-proved', 'spoon-recovered', 'evidence-converged', 'ada-cleared',
      ],
    },
    ending: linkEndingProof(
      'fair-reveal-long',
      'Ada’s signed route puts her away before the last count. The access records show no spoon crossed a storage route, and the jam marks and measured rail show it slipped under the table. You return the spoon and the judges clear Ada.',
      [
        'timing-disproved', 'route-confirmed', 'arrival-confirmed', 'key-route-closed',
        'transfer-ruled-out', 'access-route-closed', 'jam-route-proved', 'table-change-proved',
        'hinge-path-proved', 'spoon-recovered', 'evidence-converged', 'ada-cleared',
      ],
    ),
    endingVariants: [
      linkEndingProof('fair-reveal-long-voice', [
        {
          prose: 'Ada’s signed route puts her away before the last count. The access records show no spoon crossed a storage route, and the jam marks and measured rail show it slipped under the table. You return the spoon and the judges clear Ada.',
          factIds: [
            'timing-disproved', 'route-confirmed', 'arrival-confirmed', 'key-route-closed',
            'transfer-ruled-out', 'access-route-closed', 'jam-route-proved', 'table-change-proved',
            'hinge-path-proved', 'spoon-recovered', 'evidence-converged', 'ada-cleared',
          ],
        },
        {
          prose: ' Ada is thanked for helping check the accusation, and her tested route is placed beside the storage and table records in the final account.',
          factIds: ['ada-included'],
        },
      ]),
      linkEndingProof('fair-reveal-long-formal', [
        {
          prose: 'Ada’s signed route puts her away before the last count. The access records show no spoon crossed a storage route, and the jam marks and measured rail show it slipped under the table. You return the spoon and the judges clear Ada.',
          factIds: [
            'timing-disproved', 'route-confirmed', 'arrival-confirmed', 'key-route-closed',
            'transfer-ruled-out', 'access-route-closed', 'jam-route-proved', 'table-change-proved',
            'hinge-path-proved', 'spoon-recovered', 'evidence-converged', 'ada-cleared',
          ],
        },
        {
          prose: ' Ada receives the clear ruling in calm, direct terms, with each of the three records entered before any judgement about blame.',
          factIds: ['ada-formal-ruling'],
        },
      ]),
    ],
  },
};

/** The fixed false-accusation Adventures, authored separately for each length. */
export const falseAccusationAdventures: readonly FixedAdventure[] = [
  falseAccusationShort,
  falseAccusationMedium,
  falseAccusationLong,
];
