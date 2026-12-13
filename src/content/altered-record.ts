import type { FixedAdventure } from '../fixed-adventures';
import type { AdventureWorld } from '../adventure-world';
import type { ContentPack } from './format';
import { linkEndingProof } from '../adventure-proof';

const alteredLedgerShortPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-hall',
  places: [
    { id: 'village-hall', name: 'Village hall', description: ['Mina Wren waits beside the honey-cake display while the pantry count is checked.'] },
    {
      id: 'pantry-office', name: 'Pantry office',
      description: ['Clara Cobb checks the Official pantry tally while fourteen jars remain on the shelf.'],
      descriptionVariants: [
        {
          conditions: { stepsDone: ['hear-clara-out'] },
          text: ['Clara has the records spread open and watches to see whether you will listen.'],
        },
        {
          conditions: { stepsDone: ['keep-to-records'] },
          text: ['Clara keeps both hands beside the file while the paper trail is checked.'],
        },
      ],
    },
    { id: 'bee-yard', name: 'Bee yard', description: ['Idris Bloom keeps the Dispatch note under a smooth stone beside the hives.'] },
    { id: 'school-kitchen', name: 'School kitchen', description: ['Nell Mallow has the signed Transfer slip beside four clean honey jars and an unfinished sponge cake.'] },
    { id: 'print-shop', name: 'Print shop', description: ['The Carbon correction copy shows the original tally beneath the changed pantry page.'] },
    { id: 'orchard-path', name: 'Orchard path', description: ['Handcart tracks lead from the bee yard towards the village pantry.'] },
    { id: 'honey-store', name: 'Honey store', description: ['Empty crates show that the delivery was split before the final pantry count.'] },
    { id: 'record-desk', name: 'Record desk', description: ['The correction book is open beside a filing note from Clara Cobb.'] },
  ],
  exits: [
    { id: 'hall-pantry', fromPlaceId: 'village-hall', toPlaceId: 'pantry-office', locked: false },
    { id: 'pantry-hall', fromPlaceId: 'pantry-office', toPlaceId: 'village-hall', locked: false },
    { id: 'pantry-bees', fromPlaceId: 'pantry-office', toPlaceId: 'bee-yard', locked: false },
    { id: 'bees-pantry', fromPlaceId: 'bee-yard', toPlaceId: 'pantry-office', locked: false },
    { id: 'bees-school', fromPlaceId: 'bee-yard', toPlaceId: 'school-kitchen', locked: false },
    { id: 'school-bees', fromPlaceId: 'school-kitchen', toPlaceId: 'bee-yard', locked: false },
    { id: 'school-print', fromPlaceId: 'school-kitchen', toPlaceId: 'print-shop', locked: false },
    { id: 'print-school', fromPlaceId: 'print-shop', toPlaceId: 'school-kitchen', locked: false },
    { id: 'print-orchard', fromPlaceId: 'print-shop', toPlaceId: 'orchard-path', locked: false },
    { id: 'orchard-print', fromPlaceId: 'orchard-path', toPlaceId: 'print-shop', locked: false },
    { id: 'orchard-store', fromPlaceId: 'orchard-path', toPlaceId: 'honey-store', locked: false },
    { id: 'store-orchard', fromPlaceId: 'honey-store', toPlaceId: 'orchard-path', locked: false },
    { id: 'store-records', fromPlaceId: 'honey-store', toPlaceId: 'record-desk', locked: false },
    { id: 'records-store', fromPlaceId: 'record-desk', toPlaceId: 'honey-store', locked: false },
  ],
  characters: [
    {
      id: 'mina', name: 'Mina Wren', placeId: 'village-hall',
      description: ['Mina looks after the village pantry and wants a clear answer before anyone makes a fuss.'],
      motive: ['She needs the two totals explained before the honey-cake class starts.'],
      conversations: [
        { id: 'count', label: 'The pantry count', aliases: ['ledger', 'jars'], response: ['Start at the Pantry office. The shelf count covers only the jars still there, so compare it with the delivery and school records before changing the total.'] },
        {
          id: 'hear-clara', label: 'Hear Clara out', aliases: ['hear Clara out', 'trust Clara'],
          choiceStepId: 'hear-clara-out',
          response: ['I will not decide why Clara changed the page before you have a chance to ask her. Give her room to explain it.'],
        },
        {
          id: 'records-first', label: 'Keep to the records', aliases: ['records', 'check Clara'],
          choiceStepId: 'keep-to-records',
          response: ['The numbers come first. Check the records before relying on anyone’s account.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'hear-clara-out',
          summary: ['Mina said Clara should have room to explain the discrepancy.'],
        },
        {
          sourceStepId: 'keep-to-records',
          summary: ['Mina said the records should be checked before relying on Clara’s account.'],
        },
      ],
    },
    {
      id: 'clara', name: 'Clara Cobb', placeId: 'pantry-office',
      description: ['Clara is new to the pantry records. One blue-stained cuff shows where she has been working.'],
      motive: ['She wants to correct the page without hiding what happened to the school transfer.'],
      conversations: [
        {
          id: 'entry', label: 'The altered entry', aliases: ['ledger', 'eighteen'],
          response: ['The shelf held fourteen after the school collection. I changed the page to match that count, but I still need to add the school transfer.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['hear-clara-out'] },
              text: ['Thank you for asking me directly. I changed the page to match the shelf, then paused because the school transfer still had to be added.'],
            },
            {
              conditions: { stepsDone: ['keep-to-records'] },
              text: ['Check the shelf count, the delivery and the school transfer. I changed the page before the transfer was added.'],
            },
          ],
        },
        {
          id: 'explain-entry', label: 'Let Clara explain', aliases: ['explain', 'hear her account'],
          choiceStepId: 'let-clara-explain',
          response: ['I changed the count to match the fourteen jars left on the shelf. I meant to add the school’s four jars, but the unfinished page was taken before I could file it.'],
        },
        {
          id: 'bare-facts', label: 'Ask for the bare facts', aliases: ['bare facts', 'facts first'],
          choiceStepId: 'ask-for-bare-facts',
          response: ['The pantry tally said fourteen because that was the shelf count. The school transfer was not yet in the record.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'let-clara-explain',
          summary: ['Clara said she changed the count to match the pantry shelf and meant to add the school transfer.'],
        },
        {
          sourceStepId: 'ask-for-bare-facts',
          summary: ['Clara said she had changed the page to fourteen before the transfer was added.'],
        },
      ],
    },
    {
      id: 'idris', name: 'Idris Bloom', placeId: 'bee-yard',
      description: ['Idris labels every hive and jar, then writes the count down a second time.'],
      motive: ['He wants the village to check the number of jars that left the bee yard.'],
      conversations: [
        { id: 'delivery', label: 'The honey delivery', aliases: ['dispatch', 'jars'], response: ['Eighteen jars left here. My delivery note records them before the cart stopped at the school.'] },
      ],
    },
    {
      id: 'nell', name: 'Nell Mallow', placeId: 'school-kitchen',
      description: ['Nell is the school cook, and she keeps receipts as carefully as recipes.'],
      motive: ['She wants the school’s four jars recorded as part of the delivery.'],
      conversations: [
        {
          id: 'jars', label: 'The four jars', aliases: ['transfer', 'receipt'],
          response: ['We collected four jars from the cart. Compare the signed transfer form with the school count, then add it to the pantry record.'],
        },
        {
          id: 'room-for-clara', label: 'Give Clara room to put it right',
          aliases: ['give Clara room', 'hear Clara out'],
          choiceStepId: 'give-clara-room',
          response: ['We collected four jars from the cart. Tell Clara I will keep space for her account while the record is corrected.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['let-clara-explain'] },
              text: ['We collected four jars from the cart. Tell Clara I will keep space for her account while the record is corrected.'],
            },
            {
              conditions: { stepsDone: ['ask-for-bare-facts'] },
              text: ['We collected four jars from the cart. Clara gave the bare facts, and we can still leave room for the correction without blaming her.'],
            },
          ],
        },
        {
          id: 'formal-correction', label: 'Keep the correction formal',
          aliases: ['formal correction', 'formal'],
          choiceStepId: 'keep-correction-formal',
          response: ['We collected four jars from the cart. Tell Clara the correction must follow the usual checks.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['let-clara-explain'] },
              text: ['We collected four jars from the cart. Clara has explained herself; the correction can still follow the usual checks.'],
            },
            {
              conditions: { stepsDone: ['ask-for-bare-facts'] },
              text: ['We collected four jars from the cart. Tell Clara the correction must follow the usual checks.'],
            },
          ],
        },
      ],
      testimony: [
        {
          sourceStepId: 'give-clara-room',
          summary: ['Nell said the transfer should be recorded without treating Clara as dishonest.'],
        },
        {
          sourceStepId: 'keep-correction-formal',
          summary: ['Nell said the transfer should be recorded through the usual checks.'],
        },
      ],
    },
  ],
  items: [
    { id: 'official-tally', placeId: 'pantry-office', name: 'Official pantry tally', description: ['The total now says fourteen jars arrived, with the first digit written over darker.'], reading: ['Pantry tally: fourteen jars arrived. The first digit is written over in darker ink.'] },
    { id: 'dispatch-note', placeId: 'bee-yard', name: 'Dispatch note', description: ['Idris Bloom recorded eighteen sealed jars leaving the bee yard.'], reading: ['Dispatch: eighteen sealed jars left the bee yard. Recorded by Idris Bloom.'] },
    { id: 'transfer-slip', placeId: 'school-kitchen', name: 'Transfer slip', description: ['Nell Mallow signed for four jars collected from the delivery cart.'], reading: ['Transfer: four jars collected from the delivery cart. Signed by Nell Mallow.'] },
    { id: 'correction-copy', placeId: 'print-shop', name: 'Carbon correction copy', description: ['The faint original says eighteen beneath the later fourteen written on the pantry page.'], reading: ['Carbon copy: eighteen jars. The later pantry page says fourteen over the original number.'] },
  ],
  clues: [
    { id: 'shelf-count', placeId: 'pantry-office', name: 'Pantry shelf count', text: ['Fourteen jars are still on the pantry shelf. That count does not say how many were delivered before the school collected its share.'] },
    { id: 'dispatch-count', placeId: 'bee-yard', name: 'Dispatch board count', text: ['A separate board records eighteen jars ready for the delivery cart.'] },
    { id: 'school-count', placeId: 'school-kitchen', name: 'School stock mark', text: ['Four marks on the school fridge list match the four jars on the transfer slip.'] },
    { id: 'clara-memo', placeId: 'record-desk', name: 'Clara’s filing memo', text: ['Clara wrote that fourteen matched the shelf after the school collection. She planned to add the school transfer to the record, but had not filed it.'] },
  ],
  puzzles: [
    {
      id: 'compare-tally', placeId: 'pantry-office', family: 'compare-clues',
      prompt: ['Compare the Official pantry tally with the Pantry shelf count. Do both records cover the same stage of the delivery?'],
      completion: ['The pantry tally counts only the fourteen jars left on the shelf, not the full delivery.'],
    },
    {
      id: 'confirm-delivery', placeId: 'bee-yard', family: 'compare-clues',
      prompt: ['Compare the Dispatch note with the Dispatch board count.'],
      completion: ['Both bee-yard records say eighteen jars left together, before the cart split the load.'],
    },
    {
      id: 'prove-transfer', placeId: 'school-kitchen', family: 'compare-clues',
      prompt: ['Compare the Transfer slip with the School stock mark.'],
      completion: ['The signed form and school count agree: four jars went to the school before the final pantry count.'],
    },
    {
      id: 'file-correction', placeId: 'record-desk', family: 'compare-clues',
      prompt: ['Use the Carbon correction copy with Clara’s filing memo to file the correction.'],
      completion: ['The original total was eighteen. Clara changed it to fourteen before adding the school transfer, so the final record needs both counts. You file the correction.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'altered-ledger-short', name: 'The Borrowed Honey Ledger',
      introduction: ['The pantry record says fourteen honey jars arrived, but the bee yard says eighteen left for the village. Mina Wren needs to know where the four-jar difference went before the honey-cake class starts. Compare the records and explain what each count includes.'],
      lengths: {
        short: {
          placeIds: ['village-hall', 'pantry-office', 'bee-yard', 'school-kitchen', 'print-shop', 'orchard-path', 'honey-store', 'record-desk'],
          requiredStepIds: ['compare-tally', 'confirm-delivery', 'prove-transfer', 'file-correction'],
        },
        medium: { placeIds: [], requiredStepIds: [] },
        long: { placeIds: [], requiredStepIds: [] },
      },
      dependencies: {
        'compare-tally': [],
        'confirm-delivery': ['compare-tally'],
        'prove-transfer': ['confirm-delivery'],
        'file-correction': ['prove-transfer'],
      },
      endingIds: [
        'ledger-set-right-short',
        'ledger-set-right-short-room',
        'ledger-set-right-short-formal',
      ],
    },
  ],
  endings: [
    {
      id: 'ledger-set-right-short',
      conditions: {},
      text: [
        { kind: 'character', id: 'idris' },
        ' delivered eighteen honey jars. ',
        { kind: 'character', id: 'nell' },
        ' received four at the school kitchen, and fourteen jars stayed at the pantry. ',
        { kind: 'character', id: 'clara' },
        ' changed the ',
        { kind: 'item', id: 'official-tally' },
        ' from eighteen to fourteen before she added the school transfer. You file the corrected record: eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry.',
      ],
    },
    {
      id: 'ledger-set-right-short-room',
      conditions: { stepsDone: ['give-clara-room'] },
      text: [
        { kind: 'character', id: 'idris' },
        ' delivered eighteen honey jars. ',
        { kind: 'character', id: 'nell' },
        ' received four at the school kitchen, and fourteen jars stayed at the pantry. ',
        { kind: 'character', id: 'clara' },
        ' changed the ',
        { kind: 'item', id: 'official-tally' },
        ' from eighteen to fourteen before she added the school transfer. You file the corrected record: eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry.',
        ' Clara is thanked for naming the mistake and is given a clear place in the correction.',
      ],
    },
    {
      id: 'ledger-set-right-short-formal',
      conditions: { stepsDone: ['keep-correction-formal'] },
      text: [
        { kind: 'character', id: 'idris' },
        ' delivered eighteen honey jars. ',
        { kind: 'character', id: 'nell' },
        ' received four at the school kitchen, and fourteen jars stayed at the pantry. ',
        { kind: 'character', id: 'clara' },
        ' changed the ',
        { kind: 'item', id: 'official-tally' },
        ' from eighteen to fourteen before she added the school transfer. You file the corrected record: eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry.',
        ' Clara completes the correction under the usual record checks, with the error set down plainly.',
      ],
    },
  ],
  solution: {
    steps: [
      { id: 'compare-tally', placeId: 'pantry-office', conditions: { itemsHeld: ['official-tally'], cluesRevealed: ['shelf-count'] }, effects: [] },
      { id: 'confirm-delivery', placeId: 'bee-yard', conditions: { itemsHeld: ['dispatch-note'], cluesRevealed: ['dispatch-count'], stepsDone: ['compare-tally'] }, effects: [] },
      { id: 'prove-transfer', placeId: 'school-kitchen', conditions: { itemsHeld: ['transfer-slip'], cluesRevealed: ['school-count'], stepsDone: ['confirm-delivery'] }, effects: [] },
      { id: 'file-correction', placeId: 'record-desk', conditions: { itemsHeld: ['correction-copy'], cluesRevealed: ['clara-memo'], stepsDone: ['prove-transfer'] }, effects: [] },
      {
        id: 'hear-clara-out', placeId: 'village-hall', conditions: {},
        effects: [], choiceId: 'clara-trust',
      },
      {
        id: 'keep-to-records', placeId: 'village-hall', conditions: {},
        effects: [], choiceId: 'clara-trust',
      },
      {
        id: 'let-clara-explain', placeId: 'pantry-office',
        conditions: { choicesMade: ['clara-trust'] },
        effects: [], choiceId: 'clara-handling',
      },
      {
        id: 'ask-for-bare-facts', placeId: 'pantry-office',
        conditions: { choicesMade: ['clara-trust'] },
        effects: [], choiceId: 'clara-handling',
      },
      {
        id: 'give-clara-room', placeId: 'school-kitchen',
        conditions: {
          stepsDone: ['prove-transfer'],
          choicesMade: ['clara-trust', 'clara-handling'],
        },
        effects: [], choiceId: 'clara-treatment',
      },
      {
        id: 'keep-correction-formal', placeId: 'school-kitchen',
        conditions: {
          stepsDone: ['prove-transfer'],
          choicesMade: ['clara-trust', 'clara-handling'],
        },
        effects: [], choiceId: 'clara-treatment',
      },
    ],
    goal: {
      placeId: 'record-desk',
      conditions: {
        stepsDone: ['compare-tally', 'confirm-delivery', 'prove-transfer', 'file-correction'],
      },
    },
  },
} as const satisfies ContentPack;

function worldFor(pack: ContentPack): AdventureWorld {
  return {
    startPlaceId: pack.startPlaceId,
    places: pack.places.map(({ id }) => ({ id })),
    exits: pack.exits,
    items: pack.items.map(({ id, placeId }) =>
      placeId === undefined ? { id } : { id, placeId }),
    clues: pack.clues.map(({ id, placeId }) =>
      placeId === undefined ? { id } : { id, placeId }),
    solution: pack.solution,
  };
}

const alteredLedgerShort: FixedAdventure = {
  id: 'altered-ledger-short',
  shareWord: 'alteredledger-short',
  settings: {
    length: 'short',
    genre: 'cosy-mystery',
    catalogueId: 'altered-ledger-short',
  },
  pack: alteredLedgerShortPack,
  world: worldFor(alteredLedgerShortPack),
  plot: alteredLedgerShortPack.plots[0],
  proof: {
    facts: [
      { id: 'shelf-total-fourteen', claim: 'The official pantry tally was changed to fourteen to match the jars left on the shelf.', sourceStepId: 'compare-tally', entityRefs: [{ kind: 'place', id: 'pantry-office' }, { kind: 'item', id: 'official-tally' }, { kind: 'clue', id: 'shelf-count' }] },
      { id: 'delivery-eighteen', claim: 'Idris Bloom sent eighteen jars from the bee yard.', sourceStepId: 'confirm-delivery', entityRefs: [{ kind: 'place', id: 'bee-yard' }, { kind: 'character', id: 'idris' }, { kind: 'item', id: 'dispatch-note' }] },
      { id: 'school-transfer-four', claim: 'Nell Mallow received four jars at the school kitchen.', sourceStepId: 'prove-transfer', entityRefs: [{ kind: 'place', id: 'school-kitchen' }, { kind: 'character', id: 'nell' }, { kind: 'item', id: 'transfer-slip' }] },
      { id: 'clara-corrected', claim: 'Clara Cobb changed the delivery count from eighteen to fourteen before she added the school transfer, and you filed the correction.', sourceStepId: 'file-correction', entityRefs: [{ kind: 'place', id: 'record-desk' }, { kind: 'character', id: 'clara' }, { kind: 'item', id: 'correction-copy' }, { kind: 'clue', id: 'clara-memo' }] },
    ],
    consequenceFacts: [
      {
        id: 'clara-room-given',
        claim: 'Clara is thanked for naming the mistake and is given a clear place in the correction.',
        sourceStepId: 'give-clara-room',
        entityRefs: [{ kind: 'character', id: 'clara' }],
      },
      {
        id: 'clara-formal-correction',
        claim: 'Clara completes the correction under the usual record checks, with the error set down plainly.',
        sourceStepId: 'keep-correction-formal',
        entityRefs: [{ kind: 'character', id: 'clara' }],
      },
    ],
    storyPurpose: {
      text: 'Explain why the pantry count and the delivery count disagree.',
      factIds: ['shelf-total-fourteen', 'delivery-eighteen', 'school-transfer-four', 'clara-corrected'],
    },
    objective: {
      text: 'Work out why the pantry total and the delivery total disagree, then file the correct count and transfer.',
      factIds: ['shelf-total-fourteen', 'delivery-eighteen', 'school-transfer-four', 'clara-corrected'],
    },
    ending: linkEndingProof('ledger-set-right-short', [
      { prose: { kind: 'character', id: 'idris' }, factIds: ['delivery-eighteen'] },
      { prose: ' delivered eighteen honey jars. ', factIds: ['delivery-eighteen'] },
      { prose: { kind: 'character', id: 'nell' }, factIds: ['school-transfer-four'] },
      { prose: ' received four at the school kitchen, and fourteen jars stayed at the pantry. ', factIds: ['school-transfer-four', 'shelf-total-fourteen'] },
      { prose: { kind: 'character', id: 'clara' }, factIds: ['clara-corrected'] },
      { prose: ' changed the ', factIds: ['clara-corrected'] },
      { prose: { kind: 'item', id: 'official-tally' }, factIds: ['shelf-total-fourteen', 'clara-corrected'] },
      {
        prose: ' from eighteen to fourteen before she added the school transfer. You file the corrected record: eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry.',
        factIds: [
          'shelf-total-fourteen', 'delivery-eighteen',
          'school-transfer-four', 'clara-corrected',
        ],
      },
    ]),
    endingVariants: [
      linkEndingProof('ledger-set-right-short-room', [
        { prose: { kind: 'character', id: 'idris' }, factIds: ['delivery-eighteen'] },
        { prose: ' delivered eighteen honey jars. ', factIds: ['delivery-eighteen'] },
        { prose: { kind: 'character', id: 'nell' }, factIds: ['school-transfer-four'] },
        {
          prose: ' received four at the school kitchen, and fourteen jars stayed at the pantry. ',
          factIds: ['school-transfer-four', 'shelf-total-fourteen'],
        },
        { prose: { kind: 'character', id: 'clara' }, factIds: ['clara-corrected'] },
        { prose: ' changed the ', factIds: ['clara-corrected'] },
        {
          prose: { kind: 'item', id: 'official-tally' },
          factIds: ['shelf-total-fourteen', 'clara-corrected'],
        },
        {
          prose: ' from eighteen to fourteen before she added the school transfer. You file the corrected record: eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry.',
          factIds: [
            'shelf-total-fourteen', 'delivery-eighteen',
            'school-transfer-four', 'clara-corrected',
          ],
        },
        {
          prose: ' Clara is thanked for naming the mistake and is given a clear place in the correction.',
          factIds: ['clara-room-given'],
        },
      ]),
      linkEndingProof('ledger-set-right-short-formal', [
        { prose: { kind: 'character', id: 'idris' }, factIds: ['delivery-eighteen'] },
        { prose: ' delivered eighteen honey jars. ', factIds: ['delivery-eighteen'] },
        { prose: { kind: 'character', id: 'nell' }, factIds: ['school-transfer-four'] },
        {
          prose: ' received four at the school kitchen, and fourteen jars stayed at the pantry. ',
          factIds: ['school-transfer-four', 'shelf-total-fourteen'],
        },
        { prose: { kind: 'character', id: 'clara' }, factIds: ['clara-corrected'] },
        { prose: ' changed the ', factIds: ['clara-corrected'] },
        {
          prose: { kind: 'item', id: 'official-tally' },
          factIds: ['shelf-total-fourteen', 'clara-corrected'],
        },
        {
          prose: ' from eighteen to fourteen before she added the school transfer. You file the corrected record: eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry.',
          factIds: [
            'shelf-total-fourteen', 'delivery-eighteen',
            'school-transfer-four', 'clara-corrected',
          ],
        },
        {
          prose: ' Clara completes the correction under the usual record checks, with the error set down plainly.',
          factIds: ['clara-formal-correction'],
        },
      ]),
    ],
  },
};

const alteredLedgerMediumPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-hall',
  places: [
    { id: 'village-hall', name: 'Village hall', description: ['Mina Wren has laid out the papers that disagree about the day’s honey delivery.'] },
    { id: 'pantry-office', name: 'Pantry office', description: ['The pantry tally says fourteen arrived, while a faint mark underneath suggests it once said eighteen.'] },
    { id: 'bee-yard', name: 'Bee yard', description: ['Idris Bloom’s delivery book is clipped to the gate beside a separate count board.'] },
    { id: 'weighing-room', name: 'Weighing room', description: ['A brass scale stands beside the weight record for the full honey-cart load.'] },
    { id: 'school-gate', name: 'School gate', description: ['A painted timetable shows when the handcart stopped for the cooking class.'] },
    { id: 'school-kitchen', name: 'School kitchen', description: ['Four honey jars wait beside the signed school transfer form.'] },
    { id: 'school-pantry', name: 'School pantry', description: ['The meal list shows where the four transferred jars were used.'] },
    { id: 'cart-shed', name: 'Cart shed', description: ['Pip Rook has pinned up a route board showing each stop.'] },
    { id: 'market-lane', name: 'Market lane', description: ['The honey stall was closed, and no sale is listed for delivery day.'] },
    { id: 'print-shop', name: 'Print shop', description: ['The printer’s clean copy still shows the tally’s original total.'] },
    {
      id: 'cobb-study', name: 'Cobb study',
      description: ['Clara Cobb’s working notes hold crossed-out sums and a hurried explanation.'],
      descriptionVariants: [
        {
          conditions: { stepsDone: ['hear-clara-out'] },
          text: ['Clara has left the delayed school form open beside her working sums, ready to explain the sequence.'],
        },
        {
          conditions: { stepsDone: ['keep-to-records'] },
          text: ['Clara has separated the filed tally from the delayed school form and waits for each page to be checked.'],
        },
      ],
    },
    { id: 'bridge-path', name: 'Bridge path', description: ['The handcart tracks show the cart crossing the bridge on its way out and back.'] },
    { id: 'honey-store', name: 'Honey store', description: ['Fourteen jars remain in the pantry, matching the end of the delivery route.'] },
    { id: 'council-room', name: 'Council room', description: ['A notice says transfers must be added to the delivery record before the final pantry count is filed.'] },
    { id: 'ledger-cabinet', name: 'Ledger cabinet', description: ['A blank correction form is filed behind a label for unfinished delivery records.'] },
    { id: 'record-desk', name: 'Record desk', description: ['Clara’s filing note and the correction book are ready for the full delivery account.'] },
  ],
  exits: [
    { id: 'hall-pantry', fromPlaceId: 'village-hall', toPlaceId: 'pantry-office', locked: false },
    { id: 'pantry-hall', fromPlaceId: 'pantry-office', toPlaceId: 'village-hall', locked: false },
    { id: 'pantry-bees', fromPlaceId: 'pantry-office', toPlaceId: 'bee-yard', locked: true },
    { id: 'bees-pantry', fromPlaceId: 'bee-yard', toPlaceId: 'pantry-office', locked: false },
    { id: 'bees-weigh', fromPlaceId: 'bee-yard', toPlaceId: 'weighing-room', locked: true },
    { id: 'weigh-bees', fromPlaceId: 'weighing-room', toPlaceId: 'bee-yard', locked: false },
    { id: 'weigh-gate', fromPlaceId: 'weighing-room', toPlaceId: 'school-gate', locked: true },
    { id: 'gate-weigh', fromPlaceId: 'school-gate', toPlaceId: 'weighing-room', locked: false },
    { id: 'gate-kitchen', fromPlaceId: 'school-gate', toPlaceId: 'school-kitchen', locked: false },
    { id: 'kitchen-gate', fromPlaceId: 'school-kitchen', toPlaceId: 'school-gate', locked: false },
    { id: 'kitchen-pantry', fromPlaceId: 'school-kitchen', toPlaceId: 'school-pantry', locked: true },
    { id: 'pantry-kitchen', fromPlaceId: 'school-pantry', toPlaceId: 'school-kitchen', locked: false },
    { id: 'pantry-cart', fromPlaceId: 'school-pantry', toPlaceId: 'cart-shed', locked: true },
    { id: 'cart-pantry', fromPlaceId: 'cart-shed', toPlaceId: 'school-pantry', locked: false },
    { id: 'cart-market', fromPlaceId: 'cart-shed', toPlaceId: 'market-lane', locked: true },
    { id: 'market-cart', fromPlaceId: 'market-lane', toPlaceId: 'cart-shed', locked: false },
    { id: 'market-print', fromPlaceId: 'market-lane', toPlaceId: 'print-shop', locked: false },
    { id: 'print-market', fromPlaceId: 'print-shop', toPlaceId: 'market-lane', locked: false },
    { id: 'print-study', fromPlaceId: 'print-shop', toPlaceId: 'cobb-study', locked: true },
    { id: 'study-print', fromPlaceId: 'cobb-study', toPlaceId: 'print-shop', locked: false },
    { id: 'study-bridge', fromPlaceId: 'cobb-study', toPlaceId: 'bridge-path', locked: false },
    { id: 'bridge-study', fromPlaceId: 'bridge-path', toPlaceId: 'cobb-study', locked: false },
    { id: 'bridge-store', fromPlaceId: 'bridge-path', toPlaceId: 'honey-store', locked: false },
    { id: 'store-bridge', fromPlaceId: 'honey-store', toPlaceId: 'bridge-path', locked: false },
    { id: 'store-council', fromPlaceId: 'honey-store', toPlaceId: 'council-room', locked: false },
    { id: 'council-store', fromPlaceId: 'council-room', toPlaceId: 'honey-store', locked: false },
    { id: 'council-ledger', fromPlaceId: 'council-room', toPlaceId: 'ledger-cabinet', locked: false },
    { id: 'ledger-council', fromPlaceId: 'ledger-cabinet', toPlaceId: 'council-room', locked: false },
    { id: 'ledger-records', fromPlaceId: 'ledger-cabinet', toPlaceId: 'record-desk', locked: false },
    { id: 'records-ledger', fromPlaceId: 'record-desk', toPlaceId: 'ledger-cabinet', locked: false },
  ],
  characters: [
    {
      id: 'mina', name: 'Mina Wren', placeId: 'village-hall',
      description: ['Mina looks after the pantry and wants facts checked before blame starts.'],
      motive: ['She needs a clear account without turning a wrong entry into a village argument.'],
      conversations: [
        { id: 'records', label: 'Independent records', aliases: ['ledger', 'proof'], response: ['Do not trust one page on its own. Compare the delivery, school, cart and print records before correcting the pantry book.'] },
        {
          id: 'hear-clara', label: 'Hear Clara out', aliases: ['hear Clara out', 'trust Clara'],
          choiceStepId: 'hear-clara-out',
          response: ['Give Clara room to explain how the school form arrived late. Then check her account against the separate delivery, route and print records.'],
        },
        {
          id: 'records-first', label: 'Keep to the records', aliases: ['records first', 'check Clara'],
          choiceStepId: 'keep-to-records',
          response: ['Keep every record separate until the delivery, school, cart and print counts agree. Clara’s account can be checked after the papers.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'hear-clara-out',
          summary: ['Mina said Clara should explain the filing sequence while the separate records are checked.'],
        },
        {
          sourceStepId: 'keep-to-records',
          summary: ['Mina said the separate records should be checked before relying on Clara’s account.'],
        },
      ],
    },
    {
      id: 'clara', name: 'Clara Cobb', placeId: 'cobb-study',
      description: ['Clara keeps her council ribbon straight, but she looks worried about the wrong total.'],
      motive: ['She wants to explain what she changed and put the missing school transfer on the record.'],
      conversations: [
        {
          id: 'balance', label: 'The balanced page', aliases: ['altered', 'total'],
          response: ['Fourteen matched the jars left after the school collection. I changed the total before I added the school form, so I need to put the transfer beside the original delivery count.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['let-nell-explain'] },
              text: ['Nell’s account matches the delayed collection. I changed the shelf total first, then the school form gave us the missing four jars to add beside it.'],
            },
            {
              conditions: { stepsDone: ['ask-nell-record-facts'] },
              text: ['The record facts are clear: fourteen were left at the pantry and the school transfer added four. The correction must show both stages.'],
            },
          ],
        },
        {
          id: 'room-for-correction', label: 'Give Clara room to put it right',
          aliases: ['give Clara room', 'shared correction'],
          choiceStepId: 'give-clara-room',
          response: ['Let me explain the late transfer and help write the correction beside the original total. I will name my part plainly.'],
        },
        {
          id: 'formal-correction', label: 'Keep the correction formal',
          aliases: ['formal correction', 'formal'],
          choiceStepId: 'keep-correction-formal',
          response: ['I will follow the usual correction checks and record the fourteen-jar shelf count, the four-jar transfer and the original eighteen.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'give-clara-room',
          summary: ['Clara said she wanted to explain the late transfer and help write its correction beside the original total.'],
        },
        {
          sourceStepId: 'keep-correction-formal',
          summary: ['Clara said she would correct all three stages through the usual record checks.'],
        },
      ],
    },
    {
      id: 'idris', name: 'Idris Bloom', placeId: 'bee-yard',
      description: ['Idris checks every label and keeps two records of each delivery.'],
      motive: ['He wants the number that left his yard checked against an independent record.'],
      conversations: [
        { id: 'load', label: 'The full load', aliases: ['dispatch', 'cart'], response: ['My delivery sheet and Orla’s weight record were written by different people. Both say eighteen jars.'] },
      ],
    },
    {
      id: 'orla', name: 'Orla Scale', placeId: 'weighing-room',
      description: ['Orla keeps the scale at the weighbridge and reads every total aloud.'],
      motive: ['She wants her weight record checked as evidence for the full load.'],
      conversations: [
        { id: 'weight', label: 'The weight docket', aliases: ['scale', 'jars'], response: ['I counted eighteen full jars, checked their seals and sent that number to Idris before the cart moved.'] },
      ],
    },
    {
      id: 'nell', name: 'Nell Mallow', placeId: 'school-kitchen',
      description: ['Nell is the school cook, and she keeps food records beside her recipes.'],
      motive: ['She needs the school’s four jars entered as part of the delivery.'],
      conversations: [
        {
          id: 'school', label: 'The school jars', aliases: ['four', 'transfer'],
          response: ['Four jars arrived here, and the meal list accounts for all four. Record them as a school transfer, not as missing stock.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['hear-clara-out'] },
              text: ['Clara asked me to keep the signed transfer with the correction. I can tell you how the form reached the ledger late.'],
            },
            {
              conditions: { stepsDone: ['keep-to-records'] },
              text: ['The signed form gives us four jars and a filing sequence. Check the transfer record before assigning responsibility.'],
            },
          ],
        },
        {
          id: 'full-account', label: 'Ask for Nell’s full account', aliases: ['full account', 'Clara explanation'],
          choiceStepId: 'let-nell-explain',
          response: ['Clara asked for the school form as soon as it was signed, but the first collection had already left. I brought the four-jar transfer across later and kept a copy.'],
        },
        {
          id: 'record-facts', label: 'Keep Nell to the record facts', aliases: ['record facts', 'bare facts'],
          choiceStepId: 'ask-nell-record-facts',
          response: ['The school signed for four jars. The pantry page did not yet include that transfer when it was taken to be filed.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'let-nell-explain',
          summary: ['Nell said Clara’s school form arrived after the first collection, and Nell kept a copy of the four-jar transfer.'],
        },
        {
          sourceStepId: 'ask-nell-record-facts',
          summary: ['Nell said the school signed for four jars before that transfer appeared on the pantry page.'],
        },
      ],
    },
    {
      id: 'pip', name: 'Pip Rook', placeId: 'cart-shed',
      description: ['Pip drives the village cart and remembers every stop.'],
      motive: ['He wants the school stop and the pantry return shown on the same route.'],
      conversations: [
        { id: 'route', label: 'The cart route', aliases: ['school', 'manifest'], response: ['I left four jars at the school, then took fourteen to the pantry. The route record shows both stops.'] },
      ],
    },
    {
      id: 'bram', name: 'Bram Quill', placeId: 'print-shop',
      description: ['Bram keeps clean press copies in date order.'],
      motive: ['He wants Clara to check the original print before anyone blames the printer.'],
      conversations: [
        { id: 'copy', label: 'The press copy', aliases: ['eighteen', 'original'], response: ['The press printed eighteen on the clean copy. The darker fourteen was added later by hand.'] },
      ],
    },
  ],
  items: [
    { id: 'evidence-folio', placeId: 'village-hall', name: 'Evidence folio', description: ['A plain folder for keeping the day’s separate records together while you compare them.'] },
  ],
  clues: [
    { id: 'official-tally', placeId: 'pantry-office', name: 'Official pantry tally', text: ['The filed page says fourteen jars arrived, with a darker first digit written over a lighter number.'] },
    { id: 'shelf-count', placeId: 'pantry-office', name: 'Pantry shelf count', text: ['Fourteen jars remain in the pantry, so this count describes the end of the route rather than the full delivery.'] },
    { id: 'dispatch-sheet', placeId: 'bee-yard', name: 'Dispatch sheet', text: ['Idris and Mina both signed a sheet recording eighteen jars leaving the bee yard.'] },
    { id: 'dispatch-count', placeId: 'bee-yard', name: 'Dispatch board count', text: ['A separate board also lists eighteen sealed jars ready for the cart.'] },
    { id: 'weight-docket', placeId: 'weighing-room', name: 'Weight docket', text: ['Orla’s weight record accounts for eighteen full honey jars.'] },
    { id: 'scale-count', placeId: 'weighing-room', name: 'Scale count', text: ['Orla’s first calculation gives the same eighteen jars at the full sealed weight.'] },
    { id: 'transfer-slip', placeId: 'school-kitchen', name: 'Transfer slip', text: ['The school transfer form records four jars collected by the school cart.'] },
    { id: 'school-receipt', placeId: 'school-kitchen', name: 'School receipt board', text: ['The school’s separate receipt list also shows four jars.'] },
    { id: 'meal-ticket', placeId: 'school-pantry', name: 'Meal ticket', text: ['The school meal record assigns one of the transferred jars to each of four pudding batches.'] },
    { id: 'meal-batch', placeId: 'school-pantry', name: 'Pudding batch list', text: ['Four batch marks account for all four jars transferred to the school.'] },
    { id: 'cart-manifest', placeId: 'cart-shed', name: 'Cart manifest', text: ['Pip’s route record lists the bee yard, school and pantry, with four jars unloaded at the school.'] },
    { id: 'route-mark', placeId: 'cart-shed', name: 'School route mark', text: ['The route board places the school between the bee yard and the pantry.'] },
    { id: 'press-copy', placeId: 'print-shop', name: 'Original press copy', text: ['Bram’s clean print copy shows eighteen before the darker fourteen was written by hand.'] },
    { id: 'printer-proof', placeId: 'print-shop', name: 'Printer proof mark', text: ['Bram dated the print copy before Clara collected it, so the original eighteen is older than the change.'] },
    { id: 'correction-counterfoil', placeId: 'ledger-cabinet', name: 'Correction counterfoil', text: ['A blank correction form can record both the eighteen jars delivered and the four jars transferred to the school.'] },
    { id: 'clara-memo', placeId: 'record-desk', name: 'Clara’s filing memo', text: ['Clara says she changed the total to match the fourteen jars on the shelf and planned to add the four-jar school transfer later.'] },
  ],
  puzzles: [
    {
      id: 'compare-tally', placeId: 'pantry-office', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Official pantry tally to check what the pantry counted.'],
      completion: ['The fourteen-jar entry counts only the jars left at the pantry after the cart continued.'],
    },
    {
      id: 'confirm-dispatch', placeId: 'bee-yard', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Dispatch sheet to confirm the starting load.'],
      completion: ['Two separate bee-yard records say eighteen jars left for the village.'],
    },
    {
      id: 'confirm-weight', placeId: 'weighing-room', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Weight docket to check the full load.'],
      completion: ['The load weighed as eighteen full jars before the cart made its first stop.'],
    },
    {
      id: 'trace-school', placeId: 'school-kitchen', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Transfer slip to check the school delivery.'],
      completion: ['Both school records say four jars were received there.'],
    },
    {
      id: 'account-school-use', placeId: 'school-pantry', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Meal ticket to account for the school jars.'],
      completion: ['The school records account for all four jars in the cooking class.'],
    },
    {
      id: 'trace-cart', placeId: 'cart-shed', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Cart manifest to trace the delivery route.'],
      completion: ['The cart left four jars at the school and then took fourteen to the pantry.'],
    },
    {
      id: 'recover-original', placeId: 'print-shop', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Original press copy to recover the first total.'],
      completion: ['The original total was eighteen. The darker fourteen was added later by hand.'],
    },
    {
      id: 'file-correction', placeId: 'record-desk', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Correction counterfoil to file the correction.'],
      completion: ['Together, the records show eighteen jars arrived, four went to the school, and fourteen stayed at the pantry. You file one clear correction with the missing transfer included.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'altered-ledger-medium', name: 'The Borrowed Honey Ledger',
      introduction: ['The pantry record says fourteen honey jars arrived. Delivery, school and print records tell a different story, and Mina needs a clear answer before people start blaming one another. Compare what each record counted and trace where the cart went.'],
      lengths: {
        short: { placeIds: [], requiredStepIds: [] },
        medium: {
          placeIds: ['village-hall', 'pantry-office', 'bee-yard', 'weighing-room', 'school-gate', 'school-kitchen', 'school-pantry', 'cart-shed', 'market-lane', 'print-shop', 'cobb-study', 'bridge-path', 'honey-store', 'council-room', 'ledger-cabinet', 'record-desk'],
          requiredStepIds: ['compare-tally', 'confirm-dispatch', 'confirm-weight', 'trace-school', 'account-school-use', 'trace-cart', 'recover-original', 'file-correction'],
        },
        long: { placeIds: [], requiredStepIds: [] },
      },
      dependencies: {
        'compare-tally': [],
        'confirm-dispatch': ['compare-tally'],
        'confirm-weight': ['compare-tally'],
        'trace-school': ['compare-tally'],
        'account-school-use': ['trace-school'],
        'trace-cart': ['confirm-dispatch'],
        'recover-original': ['compare-tally'],
        'file-correction': ['confirm-dispatch', 'confirm-weight', 'trace-school', 'account-school-use', 'trace-cart', 'recover-original'],
      },
      endingIds: [
        'ledger-set-right-medium',
        'ledger-set-right-medium-room',
        'ledger-set-right-medium-formal',
      ],
    },
  ],
  endings: [
    {
      id: 'ledger-set-right-medium',
      conditions: {},
      text: [
        'The separate records fit one delivery. ',
        { kind: 'character', id: 'idris' },
        ' sent eighteen honey jars, and ',
        { kind: 'character', id: 'orla' },
        ' confirmed the full load at the scale. Four went to ',
        { kind: 'character', id: 'nell' },
        ' at the ',
        { kind: 'place', id: 'school-kitchen' },
        ', and ',
        { kind: 'character', id: 'pip' },
        ' recorded that stop on the cart route. ',
        { kind: 'clue', id: 'press-copy' },
        ' proves the original eighteen, while ',
        { kind: 'character', id: 'clara' },
        ' changed the tally to fourteen so it matched the shelf before she added the school transfer. Eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry. You file the correction, and the honey-cake class starts on time.',
      ],
    },
    {
      id: 'ledger-set-right-medium-room',
      conditions: { stepsDone: ['give-clara-room'] },
      text: [
        'The separate records fit one delivery. ',
        { kind: 'character', id: 'idris' },
        ' sent eighteen honey jars, and ',
        { kind: 'character', id: 'orla' },
        ' confirmed the full load at the scale. Four went to ',
        { kind: 'character', id: 'nell' },
        ' at the ',
        { kind: 'place', id: 'school-kitchen' },
        ', and ',
        { kind: 'character', id: 'pip' },
        ' recorded that stop on the cart route. ',
        { kind: 'clue', id: 'press-copy' },
        ' proves the original eighteen, while ',
        { kind: 'character', id: 'clara' },
        ' changed the tally to fourteen so it matched the shelf before she added the school transfer. Eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry. You file the correction, and the honey-cake class starts on time.',
        ' Clara is thanked for explaining the delay and is given a clear place in correcting the record.',
      ],
    },
    {
      id: 'ledger-set-right-medium-formal',
      conditions: { stepsDone: ['keep-correction-formal'] },
      text: [
        'The separate records fit one delivery. ',
        { kind: 'character', id: 'idris' },
        ' sent eighteen honey jars, and ',
        { kind: 'character', id: 'orla' },
        ' confirmed the full load at the scale. Four went to ',
        { kind: 'character', id: 'nell' },
        ' at the ',
        { kind: 'place', id: 'school-kitchen' },
        ', and ',
        { kind: 'character', id: 'pip' },
        ' recorded that stop on the cart route. ',
        { kind: 'clue', id: 'press-copy' },
        ' proves the original eighteen, while ',
        { kind: 'character', id: 'clara' },
        ' changed the tally to fourteen so it matched the shelf before she added the school transfer. Eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry. You file the correction, and the honey-cake class starts on time.',
        ' Clara completes the correction through the usual record checks, with the delay and total set out plainly.',
      ],
    },
  ],
  solution: {
    steps: [
      { id: 'compare-tally', placeId: 'pantry-office', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['official-tally', 'shelf-count'] }, effects: [{ kind: 'unlock-exit', exitId: 'pantry-bees' }] },
      { id: 'confirm-dispatch', placeId: 'bee-yard', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['dispatch-sheet', 'dispatch-count'], stepsDone: ['compare-tally'] }, effects: [{ kind: 'unlock-exit', exitId: 'bees-weigh' }] },
      { id: 'confirm-weight', placeId: 'weighing-room', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['weight-docket', 'scale-count'], stepsDone: ['compare-tally'] }, effects: [{ kind: 'unlock-exit', exitId: 'weigh-gate' }] },
      { id: 'trace-school', placeId: 'school-kitchen', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['transfer-slip', 'school-receipt'], stepsDone: ['compare-tally'] }, effects: [{ kind: 'unlock-exit', exitId: 'kitchen-pantry' }] },
      { id: 'account-school-use', placeId: 'school-pantry', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['meal-ticket', 'meal-batch'], stepsDone: ['trace-school'] }, effects: [{ kind: 'unlock-exit', exitId: 'pantry-cart' }] },
      { id: 'trace-cart', placeId: 'cart-shed', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['cart-manifest', 'route-mark'], stepsDone: ['confirm-dispatch'] }, effects: [{ kind: 'unlock-exit', exitId: 'cart-market' }] },
      { id: 'recover-original', placeId: 'print-shop', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['press-copy', 'printer-proof'], stepsDone: ['compare-tally'] }, effects: [{ kind: 'unlock-exit', exitId: 'print-study' }] },
      { id: 'file-correction', placeId: 'record-desk', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['correction-counterfoil', 'clara-memo'], stepsDone: ['confirm-dispatch', 'confirm-weight', 'trace-school', 'account-school-use', 'trace-cart', 'recover-original'] }, effects: [] },
      {
        id: 'hear-clara-out', placeId: 'village-hall',
        conditions: {}, effects: [], choiceId: 'clara-trust',
      },
      {
        id: 'keep-to-records', placeId: 'village-hall',
        conditions: {}, effects: [], choiceId: 'clara-trust',
      },
      {
        id: 'let-nell-explain', placeId: 'school-kitchen',
        conditions: { choicesMade: ['clara-trust'] },
        effects: [], choiceId: 'transfer-handling',
      },
      {
        id: 'ask-nell-record-facts', placeId: 'school-kitchen',
        conditions: { choicesMade: ['clara-trust'] },
        effects: [], choiceId: 'transfer-handling',
      },
      {
        id: 'give-clara-room', placeId: 'cobb-study',
        conditions: {
          stepsDone: ['recover-original'],
          choicesMade: ['clara-trust', 'transfer-handling'],
        },
        effects: [], choiceId: 'clara-treatment',
      },
      {
        id: 'keep-correction-formal', placeId: 'cobb-study',
        conditions: {
          stepsDone: ['recover-original'],
          choicesMade: ['clara-trust', 'transfer-handling'],
        },
        effects: [], choiceId: 'clara-treatment',
      },
    ],
    goal: {
      placeId: 'record-desk',
      conditions: { stepsDone: ['compare-tally', 'confirm-dispatch', 'confirm-weight', 'trace-school', 'account-school-use', 'trace-cart', 'recover-original', 'file-correction'] },
    },
  },
} as const satisfies ContentPack;

const alteredLedgerMedium: FixedAdventure = {
  id: 'altered-ledger-medium',
  shareWord: 'alteredledger-medium',
  settings: {
    length: 'medium',
    genre: 'cosy-mystery',
    catalogueId: 'altered-ledger-medium',
  },
  pack: alteredLedgerMediumPack,
  world: worldFor(alteredLedgerMediumPack),
  plot: alteredLedgerMediumPack.plots[0],
  proof: {
    facts: [
      { id: 'pantry-total-fourteen', claim: 'The official pantry tally records only the fourteen jars left on the shelf.', sourceStepId: 'compare-tally', entityRefs: [{ kind: 'place', id: 'pantry-office' }, { kind: 'clue', id: 'official-tally' }, { kind: 'clue', id: 'shelf-count' }] },
      { id: 'dispatch-eighteen', claim: 'Idris Bloom sent eighteen jars according to two bee-yard records.', sourceStepId: 'confirm-dispatch', entityRefs: [{ kind: 'place', id: 'bee-yard' }, { kind: 'character', id: 'idris' }, { kind: 'clue', id: 'dispatch-sheet' }] },
      { id: 'weight-eighteen', claim: 'Orla Scale independently weighed eighteen sealed jars.', sourceStepId: 'confirm-weight', entityRefs: [{ kind: 'place', id: 'weighing-room' }, { kind: 'character', id: 'orla' }, { kind: 'clue', id: 'weight-docket' }] },
      { id: 'school-received-four', claim: 'Nell Mallow received four jars at the school kitchen.', sourceStepId: 'trace-school', entityRefs: [{ kind: 'place', id: 'school-kitchen' }, { kind: 'character', id: 'nell' }, { kind: 'clue', id: 'transfer-slip' }] },
      { id: 'school-used-four', claim: 'The school cooking class used all four transferred jars.', sourceStepId: 'account-school-use', entityRefs: [{ kind: 'place', id: 'school-pantry' }, { kind: 'clue', id: 'meal-ticket' }, { kind: 'clue', id: 'meal-batch' }] },
      { id: 'cart-divided-load', claim: 'Pip Rook delivered four jars to the school and fourteen to the pantry.', sourceStepId: 'trace-cart', entityRefs: [{ kind: 'place', id: 'cart-shed' }, { kind: 'character', id: 'pip' }, { kind: 'clue', id: 'cart-manifest' }] },
      { id: 'original-eighteen', claim: 'Bram Quill’s original press copy shows eighteen before Clara changed the total.', sourceStepId: 'recover-original', entityRefs: [{ kind: 'place', id: 'print-shop' }, { kind: 'character', id: 'bram' }, { kind: 'clue', id: 'press-copy' }] },
      { id: 'clara-explained-correction', claim: 'Clara changed the total from eighteen to fourteen before adding the school transfer, and you filed the complete correction.', sourceStepId: 'file-correction', entityRefs: [{ kind: 'place', id: 'record-desk' }, { kind: 'character', id: 'clara' }, { kind: 'clue', id: 'correction-counterfoil' }, { kind: 'clue', id: 'clara-memo' }] },
    ],
    consequenceFacts: [
      {
        id: 'clara-room-given-medium',
        claim: 'Clara is thanked for explaining the delay and is given a clear place in correcting the record.',
        sourceStepId: 'give-clara-room',
        entityRefs: [{ kind: 'character', id: 'clara' }],
      },
      {
        id: 'clara-formal-correction-medium',
        claim: 'Clara completes the correction through the usual record checks, with the delay and total set out plainly.',
        sourceStepId: 'keep-correction-formal',
        entityRefs: [{ kind: 'character', id: 'clara' }],
      },
    ],
    storyPurpose: {
      text: 'Explain why the pantry tally does not match the delivery records.',
      factIds: ['pantry-total-fourteen', 'dispatch-eighteen', 'weight-eighteen', 'school-received-four', 'school-used-four', 'cart-divided-load', 'original-eighteen', 'clara-explained-correction'],
    },
    objective: {
      text: 'Compare the delivery and school records, trace the cart, and prove the correct total before fixing the pantry record.',
      factIds: ['pantry-total-fourteen', 'dispatch-eighteen', 'weight-eighteen', 'school-received-four', 'school-used-four', 'cart-divided-load', 'original-eighteen', 'clara-explained-correction'],
    },
    ending: linkEndingProof('ledger-set-right-medium', [
      {
        prose: 'The separate records fit one delivery. ',
        factIds: [
          'pantry-total-fourteen', 'dispatch-eighteen', 'weight-eighteen',
          'school-received-four', 'school-used-four', 'cart-divided-load',
          'original-eighteen', 'clara-explained-correction',
        ],
      },
      { prose: { kind: 'character', id: 'idris' }, factIds: ['dispatch-eighteen'] },
      { prose: ' sent eighteen honey jars, and ', factIds: ['dispatch-eighteen', 'weight-eighteen'] },
      { prose: { kind: 'character', id: 'orla' }, factIds: ['weight-eighteen'] },
      { prose: ' confirmed the full load at the scale. Four went to ', factIds: ['weight-eighteen', 'school-received-four'] },
      { prose: { kind: 'character', id: 'nell' }, factIds: ['school-received-four'] },
      { prose: ' at the ', factIds: ['school-received-four'] },
      { prose: { kind: 'place', id: 'school-kitchen' }, factIds: ['school-received-four'] },
      { prose: ', and ', factIds: ['cart-divided-load'] },
      { prose: { kind: 'character', id: 'pip' }, factIds: ['cart-divided-load'] },
      { prose: ' recorded that stop on the cart route. ', factIds: ['cart-divided-load', 'school-used-four'] },
      { prose: { kind: 'clue', id: 'press-copy' }, factIds: ['original-eighteen'] },
      { prose: ' proves the original eighteen, while ', factIds: ['original-eighteen'] },
      { prose: { kind: 'character', id: 'clara' }, factIds: ['clara-explained-correction'] },
      {
        prose: ' changed the tally to fourteen so it matched the shelf before she added the school transfer. Eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry. You file the correction, and the honey-cake class starts on time.',
        factIds: [
          'pantry-total-fourteen', 'school-received-four', 'school-used-four',
          'clara-explained-correction',
        ],
      },
    ]),
    endingVariants: [
      linkEndingProof('ledger-set-right-medium-room', [
        {
          prose: 'The separate records fit one delivery. ',
          factIds: [
            'pantry-total-fourteen', 'dispatch-eighteen', 'weight-eighteen',
            'school-received-four', 'school-used-four', 'cart-divided-load',
            'original-eighteen', 'clara-explained-correction',
          ],
        },
        { prose: { kind: 'character', id: 'idris' }, factIds: ['dispatch-eighteen'] },
        { prose: ' sent eighteen honey jars, and ', factIds: ['dispatch-eighteen', 'weight-eighteen'] },
        { prose: { kind: 'character', id: 'orla' }, factIds: ['weight-eighteen'] },
        { prose: ' confirmed the full load at the scale. Four went to ', factIds: ['weight-eighteen', 'school-received-four'] },
        { prose: { kind: 'character', id: 'nell' }, factIds: ['school-received-four'] },
        { prose: ' at the ', factIds: ['school-received-four'] },
        { prose: { kind: 'place', id: 'school-kitchen' }, factIds: ['school-received-four'] },
        { prose: ', and ', factIds: ['cart-divided-load'] },
        { prose: { kind: 'character', id: 'pip' }, factIds: ['cart-divided-load'] },
        { prose: ' recorded that stop on the cart route. ', factIds: ['cart-divided-load', 'school-used-four'] },
        { prose: { kind: 'clue', id: 'press-copy' }, factIds: ['original-eighteen'] },
        { prose: ' proves the original eighteen, while ', factIds: ['original-eighteen'] },
        { prose: { kind: 'character', id: 'clara' }, factIds: ['clara-explained-correction'] },
        {
          prose: ' changed the tally to fourteen so it matched the shelf before she added the school transfer. Eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry. You file the correction, and the honey-cake class starts on time.',
          factIds: [
            'pantry-total-fourteen', 'school-received-four', 'school-used-four',
            'clara-explained-correction',
          ],
        },
        {
          prose: ' Clara is thanked for explaining the delay and is given a clear place in correcting the record.',
          factIds: ['clara-room-given-medium'],
        },
      ]),
      linkEndingProof('ledger-set-right-medium-formal', [
        {
          prose: 'The separate records fit one delivery. ',
          factIds: [
            'pantry-total-fourteen', 'dispatch-eighteen', 'weight-eighteen',
            'school-received-four', 'school-used-four', 'cart-divided-load',
            'original-eighteen', 'clara-explained-correction',
          ],
        },
        { prose: { kind: 'character', id: 'idris' }, factIds: ['dispatch-eighteen'] },
        { prose: ' sent eighteen honey jars, and ', factIds: ['dispatch-eighteen', 'weight-eighteen'] },
        { prose: { kind: 'character', id: 'orla' }, factIds: ['weight-eighteen'] },
        { prose: ' confirmed the full load at the scale. Four went to ', factIds: ['weight-eighteen', 'school-received-four'] },
        { prose: { kind: 'character', id: 'nell' }, factIds: ['school-received-four'] },
        { prose: ' at the ', factIds: ['school-received-four'] },
        { prose: { kind: 'place', id: 'school-kitchen' }, factIds: ['school-received-four'] },
        { prose: ', and ', factIds: ['cart-divided-load'] },
        { prose: { kind: 'character', id: 'pip' }, factIds: ['cart-divided-load'] },
        { prose: ' recorded that stop on the cart route. ', factIds: ['cart-divided-load', 'school-used-four'] },
        { prose: { kind: 'clue', id: 'press-copy' }, factIds: ['original-eighteen'] },
        { prose: ' proves the original eighteen, while ', factIds: ['original-eighteen'] },
        { prose: { kind: 'character', id: 'clara' }, factIds: ['clara-explained-correction'] },
        {
          prose: ' changed the tally to fourteen so it matched the shelf before she added the school transfer. Eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry. You file the correction, and the honey-cake class starts on time.',
          factIds: [
            'pantry-total-fourteen', 'school-received-four', 'school-used-four',
            'clara-explained-correction',
          ],
        },
        {
          prose: ' Clara completes the correction through the usual record checks, with the delay and total set out plainly.',
          factIds: ['clara-formal-correction-medium'],
        },
      ]),
    ],
  },
};

const alteredLedgerLongPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-hall',
  places: [
    { id: 'village-hall', name: 'Village hall', description: ['Mina Wren has placed the disputed pantry tally beside a list of records that still need checking.'] },
    { id: 'pantry-office', name: 'Pantry office', description: ['Fourteen jars remain here. A darker first digit on the official total needs to be compared with the shelf count.'] },
    { id: 'bee-yard', name: 'Bee yard', description: ['Eighteen chalk marks on Idris Bloom’s gate match the number on his delivery sheet.'] },
    { id: 'weighing-room', name: 'Weighing room', description: ['Orla Scale’s brass weights sit beside the record for the full cart load.'] },
    { id: 'seal-station', name: 'Seal station', description: ['Kit Stamp has a numbered ribbon beside a record of every sealed honey jar.'] },
    { id: 'school-gate', name: 'School gate', description: ['The school bell timetable records when the handcart arrived.'] },
    { id: 'school-kitchen', name: 'School kitchen', description: ['Four jars wait beside the school transfer form and a tray of pudding bowls.'] },
    { id: 'school-pantry', name: 'School pantry', description: ['Nell Mallow has marked four jars against the day’s meal record.'] },
    { id: 'cooking-classroom', name: 'Cooking classroom', description: ['Tavi Spence’s class used one jar for each pudding group and wrote down the result.'] },
    { id: 'cart-shed', name: 'Cart shed', description: ['Pip Rook’s route board shows the load travelling from the hives to the school and pantry.'] },
    { id: 'wheel-track', name: 'Wheel track', description: ['Fresh cart tracks turn towards the school, then lead on to the pantry.'] },
    { id: 'market-lane', name: 'Market lane', description: ['Ada Purl’s market list does not show a honey delivery or sale.'] },
    { id: 'honey-stall', name: 'Honey stall', description: ['No honey sale is listed for delivery day, so the market records need checking as a possible route.'] },
    { id: 'print-shop', name: 'Print shop', description: ['Bram Quill’s clean print copy shows eighteen beneath the later darker writing.'] },
    { id: 'press-room', name: 'Press room', description: ['A dated print record shows when the clean copy left the press.'] },
    { id: 'clerk-passage', name: 'Clerk passage', description: ['Transfer forms wait in a tray under a note about the final collection of the day.'] },
    {
      id: 'cobb-study', name: 'Cobb study',
      description: ['Clara Cobb’s notes include a set of sums and an unfinished explanation.'],
      descriptionVariants: [
        {
          conditions: { stepsDone: ['hear-clara-out'] },
          text: ['Clara has set the delayed transfer beside her sums and the route records, ready to explain the order of the work.'],
        },
        {
          conditions: { stepsDone: ['keep-to-records'] },
          text: ['Clara has numbered each record and kept the delayed transfer separate until the full route is proved.'],
        },
      ],
    },
    { id: 'bridge-path', name: 'Bridge path', description: ['The tracks show the cart crossing once with the full load and later with the pantry share.'] },
    { id: 'honey-store', name: 'Honey store', description: ['The fourteen pantry jars stand in plain view. They are not hidden among the stores.'] },
    { id: 'rose-garden', name: 'Rose garden', description: ['A bench gives a clear view of the pantry and the path towards the school.'] },
    { id: 'council-room', name: 'Council room', description: ['The filing rule says every transfer must be entered before the final pantry total.'] },
    { id: 'archive-room', name: 'Archive room', description: ['Clean originals are stored in date order so older versions can be checked.'] },
    { id: 'ledger-cabinet', name: 'Ledger cabinet', description: ['A correction form waits beside the school transfer copy.'] },
    { id: 'record-desk', name: 'Record desk', description: ['The route records are ready to compare beside Clara’s unfinished filing note.'] },
  ],
  exits: [
    { id: 'hall-pantry', fromPlaceId: 'village-hall', toPlaceId: 'pantry-office', locked: false },
    { id: 'pantry-hall', fromPlaceId: 'pantry-office', toPlaceId: 'village-hall', locked: false },
    { id: 'pantry-bees', fromPlaceId: 'pantry-office', toPlaceId: 'bee-yard', locked: true },
    { id: 'bees-pantry', fromPlaceId: 'bee-yard', toPlaceId: 'pantry-office', locked: false },
    { id: 'bees-weigh', fromPlaceId: 'bee-yard', toPlaceId: 'weighing-room', locked: true },
    { id: 'weigh-bees', fromPlaceId: 'weighing-room', toPlaceId: 'bee-yard', locked: false },
    { id: 'weigh-seal', fromPlaceId: 'weighing-room', toPlaceId: 'seal-station', locked: true },
    { id: 'seal-weigh', fromPlaceId: 'seal-station', toPlaceId: 'weighing-room', locked: false },
    { id: 'seal-gate', fromPlaceId: 'seal-station', toPlaceId: 'school-gate', locked: true },
    { id: 'gate-seal', fromPlaceId: 'school-gate', toPlaceId: 'seal-station', locked: false },
    { id: 'gate-kitchen', fromPlaceId: 'school-gate', toPlaceId: 'school-kitchen', locked: false },
    { id: 'kitchen-gate', fromPlaceId: 'school-kitchen', toPlaceId: 'school-gate', locked: false },
    { id: 'kitchen-pantry', fromPlaceId: 'school-kitchen', toPlaceId: 'school-pantry', locked: true },
    { id: 'pantry-kitchen', fromPlaceId: 'school-pantry', toPlaceId: 'school-kitchen', locked: false },
    { id: 'pantry-class', fromPlaceId: 'school-pantry', toPlaceId: 'cooking-classroom', locked: true },
    { id: 'class-pantry', fromPlaceId: 'cooking-classroom', toPlaceId: 'school-pantry', locked: false },
    { id: 'class-cart', fromPlaceId: 'cooking-classroom', toPlaceId: 'cart-shed', locked: true },
    { id: 'cart-class', fromPlaceId: 'cart-shed', toPlaceId: 'cooking-classroom', locked: false },
    { id: 'cart-wheel', fromPlaceId: 'cart-shed', toPlaceId: 'wheel-track', locked: true },
    { id: 'wheel-cart', fromPlaceId: 'wheel-track', toPlaceId: 'cart-shed', locked: false },
    { id: 'wheel-market', fromPlaceId: 'wheel-track', toPlaceId: 'market-lane', locked: true },
    { id: 'market-wheel', fromPlaceId: 'market-lane', toPlaceId: 'wheel-track', locked: false },
    { id: 'market-stall', fromPlaceId: 'market-lane', toPlaceId: 'honey-stall', locked: false },
    { id: 'stall-market', fromPlaceId: 'honey-stall', toPlaceId: 'market-lane', locked: false },
    { id: 'stall-print', fromPlaceId: 'honey-stall', toPlaceId: 'print-shop', locked: true },
    { id: 'print-stall', fromPlaceId: 'print-shop', toPlaceId: 'honey-stall', locked: false },
    { id: 'print-press', fromPlaceId: 'print-shop', toPlaceId: 'press-room', locked: true },
    { id: 'press-print', fromPlaceId: 'press-room', toPlaceId: 'print-shop', locked: false },
    { id: 'press-passage', fromPlaceId: 'press-room', toPlaceId: 'clerk-passage', locked: false },
    { id: 'passage-press', fromPlaceId: 'clerk-passage', toPlaceId: 'press-room', locked: false },
    { id: 'passage-study', fromPlaceId: 'clerk-passage', toPlaceId: 'cobb-study', locked: false },
    { id: 'study-passage', fromPlaceId: 'cobb-study', toPlaceId: 'clerk-passage', locked: false },
    { id: 'study-bridge', fromPlaceId: 'cobb-study', toPlaceId: 'bridge-path', locked: false },
    { id: 'bridge-study', fromPlaceId: 'bridge-path', toPlaceId: 'cobb-study', locked: false },
    { id: 'bridge-store', fromPlaceId: 'bridge-path', toPlaceId: 'honey-store', locked: false },
    { id: 'store-bridge', fromPlaceId: 'honey-store', toPlaceId: 'bridge-path', locked: false },
    { id: 'store-garden', fromPlaceId: 'honey-store', toPlaceId: 'rose-garden', locked: false },
    { id: 'garden-store', fromPlaceId: 'rose-garden', toPlaceId: 'honey-store', locked: false },
    { id: 'garden-council', fromPlaceId: 'rose-garden', toPlaceId: 'council-room', locked: false },
    { id: 'council-garden', fromPlaceId: 'council-room', toPlaceId: 'rose-garden', locked: false },
    { id: 'council-archive', fromPlaceId: 'council-room', toPlaceId: 'archive-room', locked: false },
    { id: 'archive-council', fromPlaceId: 'archive-room', toPlaceId: 'council-room', locked: false },
    { id: 'archive-ledger', fromPlaceId: 'archive-room', toPlaceId: 'ledger-cabinet', locked: false },
    { id: 'ledger-archive', fromPlaceId: 'ledger-cabinet', toPlaceId: 'archive-room', locked: false },
    { id: 'ledger-records', fromPlaceId: 'ledger-cabinet', toPlaceId: 'record-desk', locked: false },
    { id: 'records-ledger', fromPlaceId: 'record-desk', toPlaceId: 'ledger-cabinet', locked: false },
  ],
  characters: [
    {
      id: 'mina', name: 'Mina Wren', placeId: 'village-hall',
      description: ['Mina looks after the pantry and keeps the questions in order when the villagers cannot.'],
      motive: ['She wants the full delivery explained before anyone blames a neighbour.'],
      conversations: [
        { id: 'threads', label: 'The evidence threads', aliases: ['records', 'ledger'], response: ['Start with the delivery count. Then compare the school, cart and print records to work out whether they counted the same jars at different stages.'] },
        {
          id: 'hear-clara', label: 'Hear Clara out', aliases: ['hear Clara out', 'trust Clara'],
          choiceStepId: 'hear-clara-out',
          response: ['Give Clara room to explain the delayed form, then lay that account beside the delivery, route and print records. Every part still has to agree.'],
        },
        {
          id: 'records-first', label: 'Keep to the records', aliases: ['records first', 'check Clara'],
          choiceStepId: 'keep-to-records',
          response: ['Keep the jar counts, transfer, route and print stages separate until the papers agree. Clara’s account should meet the same test.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'hear-clara-out',
          summary: ['Mina said Clara should explain the delayed form while its account is checked against the separate records.'],
        },
        {
          sourceStepId: 'keep-to-records',
          summary: ['Mina said every record stage should be checked before relying on Clara’s account.'],
        },
      ],
    },
    {
      id: 'idris', name: 'Idris Bloom', placeId: 'bee-yard',
      description: ['Idris checks delivery numbers twice and labels every hive.'],
      motive: ['He wants the full count that left his yard confirmed by separate records.'],
      conversations: [
        { id: 'dispatch', label: 'The eighteen jars', aliases: ['honey', 'count'], response: ['Eighteen sealed jars left here. The delivery, weight and seal records were written separately, so compare all three before changing the total.'] },
      ],
    },
    {
      id: 'orla', name: 'Orla Scale', placeId: 'weighing-room',
      description: ['Orla keeps the scale at the weighbridge and checks every full jar.'],
      motive: ['She wants the weight record used to check the full load.'],
      conversations: [
        { id: 'weight', label: 'The sealed load', aliases: ['eighteen', 'scale'], response: ['The load matched eighteen full jars. Every jar was still sealed when I weighed it.'] },
      ],
    },
    {
      id: 'kit', name: 'Kit Stamp', placeId: 'seal-station',
      description: ['Kit records a number for every seal and checks the list before a cart leaves.'],
      motive: ['They want all used seal numbers checked against the delivery.'],
      conversations: [
        { id: 'seals', label: 'The seal numbers', aliases: ['ribbons', 'count'], response: ['Eighteen numbers were used in a row, with no missing or cancelled number between them.'] },
      ],
    },
    {
      id: 'nell', name: 'Nell Mallow', placeId: 'school-kitchen',
      description: ['Nell keeps the school kitchen’s recipes, forms and meal records together.'],
      motive: ['She wants the four jars recorded as a transfer, not as missing stock.'],
      conversations: [
        {
          id: 'transfer', label: 'The school transfer', aliases: ['four', 'jars'],
          response: ['We received four jars for the cooking class. The meal record and class list account for every jar.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['hear-clara-out'] },
              text: ['Clara asked me to keep the signed transfer with the correction. I can explain how the first collection missed it without losing the school’s copy.'],
            },
            {
              conditions: { stepsDone: ['keep-to-records'] },
              text: ['The class, receipt and filing records all account for four jars. Check each stage before deciding who handled the late form.'],
            },
          ],
        },
        {
          id: 'full-account', label: 'Ask for Nell’s full account', aliases: ['full account', 'Clara explanation'],
          choiceStepId: 'let-nell-explain',
          response: ['Clara asked for the school form with the first collection, but that messenger left before I had signed it. I sent it and kept a copy after the jars were counted into the class.'],
        },
        {
          id: 'record-facts', label: 'Keep Nell to the record facts', aliases: ['record facts', 'bare facts'],
          choiceStepId: 'ask-nell-record-facts',
          response: ['The signed transfer records four jars. The filing copy reached the pantry after the shelf count had been written, while the school copy remained here.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'let-nell-explain',
          summary: ['Nell said the first messenger left before the four-jar transfer was signed, so she sent the form later and kept a copy.'],
        },
        {
          sourceStepId: 'ask-nell-record-facts',
          summary: ['Nell said the signed four-jar transfer reached the pantry after the shelf count was written.'],
        },
      ],
    },
    {
      id: 'tavi', name: 'Tavi Spence', placeId: 'cooking-classroom',
      description: ['Tavi labels every class bowl and writes down how much each group used.'],
      motive: ['They want the class’s four jars included in the final delivery account.'],
      conversations: [
        { id: 'batches', label: 'The four batches', aliases: ['recipe', 'honey'], response: ['We made four batches and used one jar for each. The class list shows where every jar went.'] },
      ],
    },
    {
      id: 'pip', name: 'Pip Rook', placeId: 'cart-shed',
      description: ['Pip drives the village cart and writes down every stop.'],
      motive: ['They want the school stop and pantry return kept on one route record.'],
      conversations: [
        { id: 'route', label: 'The complete route', aliases: ['cart', 'school'], response: ['Eighteen left the bee yard. I delivered four to the school, made no market sale and returned fourteen to the pantry.'] },
      ],
    },
    {
      id: 'ada', name: 'Ada Purl', placeId: 'honey-stall',
      description: ['Ada keeps the stall’s sale list on the counter where everyone can see it.'],
      motive: ['She wants the market ruled out without inventing a sale.'],
      conversations: [
        { id: 'sale', label: 'The blank sale column', aliases: ['market', 'honey'], response: ['No jar came to this stall that day. My list can rule out a market sale, but you still need the route records for the rest.'] },
      ],
    },
    {
      id: 'bram', name: 'Bram Quill', placeId: 'print-shop',
      description: ['Bram keeps dated print copies and can tell fresh handwriting from a press mark.'],
      motive: ['He wants the untouched original checked before the changed total.'],
      conversations: [
        { id: 'original', label: 'The original total', aliases: ['press', 'eighteen'], response: ['The clean copy says eighteen. Clara collected that version before the darker fourteen appeared on the pantry tally.'] },
      ],
    },
    {
      id: 'clara', name: 'Clara Cobb', placeId: 'cobb-study',
      description: ['Clara has a neat apology hidden under a page of rushed sums.'],
      motive: ['She wants to explain why the pantry page was changed before the school form was added.'],
      conversations: [
        {
          id: 'change', label: 'The changed tally', aliases: ['fourteen', 'transfer'],
          response: ['The school form arrived late. I changed eighteen to fourteen to match the jars on the shelf, planning to add the transfer note later.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['let-nell-explain'] },
              text: ['Nell’s account matches the delivery route. I changed the shelf total while the signed form was still on its way, then kept the transfer copy beside the unfinished correction.'],
            },
            {
              conditions: { stepsDone: ['ask-nell-record-facts'] },
              text: ['The school form reached the pantry after the shelf count. I can now set that late transfer beside the original eighteen without changing what either record counted.'],
            },
          ],
        },
        {
          id: 'room-for-correction', label: 'Give Clara room to put it right',
          aliases: ['give Clara room', 'shared correction'],
          choiceStepId: 'give-clara-room',
          response: ['Let me set the delayed transfer beside the route and print records and help explain the correction to everyone who relies on it.'],
        },
        {
          id: 'formal-correction', label: 'Keep the correction formal',
          aliases: ['formal correction', 'formal'],
          choiceStepId: 'keep-correction-formal',
          response: ['I will file the correction through the usual checks, with the delivery, school transfer, route and pantry count kept in their own stages.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'give-clara-room',
          summary: ['Clara said she wanted to explain the delayed transfer beside the route and print records.'],
        },
        {
          sourceStepId: 'keep-correction-formal',
          summary: ['Clara said she would keep each delivery stage explicit through the formal correction checks.'],
        },
      ],
    },
  ],
  items: [
    { id: 'evidence-folio', placeId: 'village-hall', name: 'Evidence folio', description: ['A working folder with separate pages for delivery, school, route and changed-record evidence.'] },
  ],
  clues: [
    { id: 'official-tally', placeId: 'pantry-office', name: 'Official pantry tally', text: ['The official page says fourteen arrived, with a darker first digit written over a lighter number.'] },
    { id: 'shelf-count', placeId: 'pantry-office', name: 'Pantry shelf count', text: ['Fourteen jars remain in the pantry after the cart’s last stop.'] },
    { id: 'dispatch-sheet', placeId: 'bee-yard', name: 'Dispatch sheet', text: ['Idris Bloom’s sheet records eighteen jars ready for one delivery cart.'] },
    { id: 'dispatch-mark', placeId: 'bee-yard', name: 'Gate count', text: ['A separate gate board also lists eighteen sealed jars.'] },
    { id: 'weight-docket', placeId: 'weighing-room', name: 'Weight docket', text: ['Orla’s record gives the weight of eighteen full honey jars.'] },
    { id: 'weight-copy', placeId: 'weighing-room', name: 'Duplicate weight copy', text: ['The second copy was filed before the cart left the bee yard.'] },
    { id: 'seal-roll', placeId: 'seal-station', name: 'Seal roll', text: ['Eighteen seal numbers were used in a row on the delivery.'] },
    { id: 'seal-gate-copy', placeId: 'seal-station', name: 'Gate seal copy', text: ['The cart driver signed beside the same eighteen numbered seals.'] },
    { id: 'transfer-slip', placeId: 'school-kitchen', name: 'Transfer slip', text: ['Nell signed for four jars taken from the delivery cart.'] },
    { id: 'school-board', placeId: 'school-kitchen', name: 'School receipt board', text: ['The school’s separate receipt list shows four jars arriving at class time.'] },
    { id: 'meal-ticket', placeId: 'school-pantry', name: 'Meal ticket', text: ['The meal record assigns four jars to four pudding batches, one jar each.'] },
    { id: 'jar-shelf', placeId: 'school-pantry', name: 'School jar shelf', text: ['The shelf is empty because all four jars were opened for the class.'] },
    { id: 'batch-plan', placeId: 'cooking-classroom', name: 'Batch plan', text: ['Tavi’s plan matches four opened jars to four named pudding groups.'] },
    { id: 'apron-note', placeId: 'cooking-classroom', name: 'Apron note', text: ['Four aprons show one assigned honey jar each, leaving no jar unaccounted for.'] },
    { id: 'cart-manifest', placeId: 'cart-shed', name: 'Cart manifest', text: ['Pip recorded eighteen jars leaving the bee yard, four unloaded at the school and fourteen returned to the pantry.'] },
    { id: 'route-board', placeId: 'cart-shed', name: 'Route board', text: ['The board lists the bee yard, school and pantry in that order.'] },
    { id: 'wheel-ruts', placeId: 'wheel-track', name: 'Wheel ruts', text: ['The loaded cart turns towards the school and leaves with a lighter load before reaching the pantry.'] },
    { id: 'mud-sample', placeId: 'wheel-track', name: 'Dated mud mark', text: ['The wheel pattern was recorded before the pantry’s final count.'] },
    { id: 'stall-book', placeId: 'honey-stall', name: 'Honey stall book', text: ['Ada’s sale book has no honey sale on delivery day.'] },
    { id: 'stall-board', placeId: 'honey-stall', name: 'Unsold stock board', text: ['The market board confirms that the delivery cart did not leave jars at the stall.'] },
    { id: 'press-copy', placeId: 'print-shop', name: 'Original press copy', text: ['Bram’s clean print copy says eighteen before the later darker change.'] },
    { id: 'ink-pressure', placeId: 'print-shop', name: 'Ink pressure mark', text: ['The darker fourteen sits over the printed total and was written by hand.'] },
    { id: 'delayed-transfer', placeId: 'ledger-cabinet', name: 'Delayed transfer copy', text: ['The four-jar school form reached Clara after she filed the pantry total.'] },
    { id: 'clara-memo', placeId: 'record-desk', name: 'Clara’s filing memo', text: ['Clara changed eighteen to fourteen to match the shelf and planned to add the late school transfer later.'] },
  ],
  puzzles: [
    {
      id: 'compare-tally', placeId: 'pantry-office', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Official pantry tally to check what the pantry counted.'],
      completion: ['Fourteen is the number left at the pantry after the cart’s last stop, not the number delivered.'],
    },
    {
      id: 'confirm-dispatch', placeId: 'bee-yard', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Dispatch sheet to confirm the starting load.'],
      completion: ['Two separate bee-yard records say eighteen jars left for delivery.'],
    },
    {
      id: 'confirm-weight', placeId: 'weighing-room', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Weight docket to check the full load.'],
      completion: ['Both weight records say eighteen full jars were ready before the cart moved.'],
    },
    {
      id: 'confirm-seals', placeId: 'seal-station', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Seal roll to check the sealed jar count.'],
      completion: ['Eighteen numbered seals account for every jar in the full delivery load.'],
    },
    {
      id: 'trace-school', placeId: 'school-kitchen', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Transfer slip to check the school delivery.'],
      completion: ['Two school records say four jars arrived at the cooking class.'],
    },
    {
      id: 'account-school-use', placeId: 'school-pantry', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Meal ticket to account for the school jars.'],
      completion: ['The school records show all four transferred jars were opened for the class.'],
    },
    {
      id: 'confirm-batches', placeId: 'cooking-classroom', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Batch plan to check how the school used the jars.'],
      completion: ['Four class groups account for one honey jar each.'],
    },
    {
      id: 'trace-cart', placeId: 'cart-shed', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Cart manifest to trace the full route.'],
      completion: ['The route explains eighteen jars as four delivered to the school and fourteen taken to the pantry.'],
    },
    {
      id: 'confirm-track', placeId: 'wheel-track', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Wheel ruts to check when the cart unloaded.'],
      completion: ['The cart stopped at the school and left with a lighter load before the pantry count.'],
    },
    {
      id: 'rule-out-sale', placeId: 'honey-stall', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Honey stall book to rule out a market stop.'],
      completion: ['No jar was sold or left at the market, so the market does not explain the four-jar difference.'],
    },
    {
      id: 'recover-original', placeId: 'print-shop', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Original press copy to recover the first total.'],
      completion: ['The original total was eighteen. Fourteen was written over it later by hand.'],
    },
    {
      id: 'file-correction', placeId: 'record-desk', family: 'compare-clues',
      prompt: ['Use the Evidence folio with the Delayed transfer copy to file the correction.'],
      completion: ['The evidence now explains the whole delivery: eighteen jars left the bee yard, four went to the school and fourteen stayed at the pantry. You file the complete correction.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'altered-ledger-long', name: 'The Borrowed Honey Ledger',
      introduction: ['The pantry record says fourteen jars arrived, but records from the bee yard say eighteen left for the village. School, cart and print records may explain the four-jar gap. Compare what each record counted and file a correction everyone can check.'],
      lengths: {
        short: { placeIds: [], requiredStepIds: [] },
        medium: { placeIds: [], requiredStepIds: [] },
        long: {
          placeIds: ['village-hall', 'pantry-office', 'bee-yard', 'weighing-room', 'seal-station', 'school-gate', 'school-kitchen', 'school-pantry', 'cooking-classroom', 'cart-shed', 'wheel-track', 'market-lane', 'honey-stall', 'print-shop', 'press-room', 'clerk-passage', 'cobb-study', 'bridge-path', 'honey-store', 'rose-garden', 'council-room', 'archive-room', 'ledger-cabinet', 'record-desk'],
          requiredStepIds: ['compare-tally', 'confirm-dispatch', 'confirm-weight', 'confirm-seals', 'trace-school', 'account-school-use', 'confirm-batches', 'trace-cart', 'confirm-track', 'rule-out-sale', 'recover-original', 'file-correction'],
        },
      },
      dependencies: {
        'compare-tally': [],
        'confirm-dispatch': ['compare-tally'],
        'confirm-weight': ['confirm-dispatch'],
        'confirm-seals': ['confirm-weight'],
        'trace-school': ['confirm-seals'],
        'account-school-use': ['trace-school'],
        'confirm-batches': ['account-school-use'],
        'trace-cart': ['confirm-batches'],
        'confirm-track': ['trace-cart'],
        'rule-out-sale': ['confirm-track'],
        'recover-original': ['rule-out-sale'],
        'file-correction': ['recover-original'],
      },
      endingIds: [
        'ledger-set-right-long',
        'ledger-set-right-long-room',
        'ledger-set-right-long-formal',
      ],
    },
  ],
  endings: [
    {
      id: 'ledger-set-right-long',
      conditions: {},
      text: [
        { kind: 'character', id: 'idris' },
        ' sent eighteen honey jars. ',
        { kind: 'character', id: 'orla' },
        ' and ',
        { kind: 'character', id: 'kit' },
        ' independently confirm the full load. ',
        { kind: 'character', id: 'nell' },
        ' and ',
        { kind: 'character', id: 'tavi' },
        ' account for the four jars used at the school. ',
        { kind: 'character', id: 'pip' },
        ' records the divided route, while ',
        { kind: 'character', id: 'ada' },
        ' proves there was no market sale. ',
        { kind: 'character', id: 'bram' },
        ' preserved ',
        { kind: 'clue', id: 'press-copy' },
        ' with the original total of eighteen. ',
        { kind: 'character', id: 'clara' },
        ' changed the ',
        { kind: 'clue', id: 'official-tally' },
        ' to fourteen to match the pantry shelf because the school transfer form reached her late. The correction proves that eighteen jars left the bee yard, four went to the school, and fourteen stayed at the pantry. You file the full delivery record and the missing transfer.',
      ],
    },
    {
      id: 'ledger-set-right-long-room',
      conditions: { stepsDone: ['give-clara-room'] },
      text: [
        { kind: 'character', id: 'idris' },
        ' sent eighteen honey jars. ',
        { kind: 'character', id: 'orla' },
        ' and ',
        { kind: 'character', id: 'kit' },
        ' independently confirm the full load. ',
        { kind: 'character', id: 'nell' },
        ' and ',
        { kind: 'character', id: 'tavi' },
        ' account for the four jars used at the school. ',
        { kind: 'character', id: 'pip' },
        ' records the divided route, while ',
        { kind: 'character', id: 'ada' },
        ' proves there was no market sale. ',
        { kind: 'character', id: 'bram' },
        ' preserved ',
        { kind: 'clue', id: 'press-copy' },
        ' with the original total of eighteen. ',
        { kind: 'character', id: 'clara' },
        ' changed the ',
        { kind: 'clue', id: 'official-tally' },
        ' to fourteen to match the pantry shelf because the school transfer form reached her late. The correction proves that eighteen jars left the bee yard, four went to the school, and fourteen stayed at the pantry. You file the full delivery record and the missing transfer.',
        ' Clara is thanked for explaining the delayed transfer and is given a clear place in the final filing.',
      ],
    },
    {
      id: 'ledger-set-right-long-formal',
      conditions: { stepsDone: ['keep-correction-formal'] },
      text: [
        { kind: 'character', id: 'idris' },
        ' sent eighteen honey jars. ',
        { kind: 'character', id: 'orla' },
        ' and ',
        { kind: 'character', id: 'kit' },
        ' independently confirm the full load. ',
        { kind: 'character', id: 'nell' },
        ' and ',
        { kind: 'character', id: 'tavi' },
        ' account for the four jars used at the school. ',
        { kind: 'character', id: 'pip' },
        ' records the divided route, while ',
        { kind: 'character', id: 'ada' },
        ' proves there was no market sale. ',
        { kind: 'character', id: 'bram' },
        ' preserved ',
        { kind: 'clue', id: 'press-copy' },
        ' with the original total of eighteen. ',
        { kind: 'character', id: 'clara' },
        ' changed the ',
        { kind: 'clue', id: 'official-tally' },
        ' to fourteen to match the pantry shelf because the school transfer form reached her late. The correction proves that eighteen jars left the bee yard, four went to the school, and fourteen stayed at the pantry. You file the full delivery record and the missing transfer.',
        ' Clara completes the correction through the usual record checks, with every delivery stage kept explicit.',
      ],
    },
  ],
  solution: {
    steps: [
      { id: 'compare-tally', placeId: 'pantry-office', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['official-tally', 'shelf-count'] }, effects: [{ kind: 'unlock-exit', exitId: 'pantry-bees' }] },
      { id: 'confirm-dispatch', placeId: 'bee-yard', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['dispatch-sheet', 'dispatch-mark'], stepsDone: ['compare-tally'] }, effects: [{ kind: 'unlock-exit', exitId: 'bees-weigh' }] },
      { id: 'confirm-weight', placeId: 'weighing-room', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['weight-docket', 'weight-copy'], stepsDone: ['confirm-dispatch'] }, effects: [{ kind: 'unlock-exit', exitId: 'weigh-seal' }] },
      { id: 'confirm-seals', placeId: 'seal-station', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['seal-roll', 'seal-gate-copy'], stepsDone: ['confirm-weight'] }, effects: [{ kind: 'unlock-exit', exitId: 'seal-gate' }] },
      { id: 'trace-school', placeId: 'school-kitchen', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['transfer-slip', 'school-board'], stepsDone: ['confirm-seals'] }, effects: [{ kind: 'unlock-exit', exitId: 'kitchen-pantry' }] },
      { id: 'account-school-use', placeId: 'school-pantry', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['meal-ticket', 'jar-shelf'], stepsDone: ['trace-school'] }, effects: [{ kind: 'unlock-exit', exitId: 'pantry-class' }] },
      { id: 'confirm-batches', placeId: 'cooking-classroom', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['batch-plan', 'apron-note'], stepsDone: ['account-school-use'] }, effects: [{ kind: 'unlock-exit', exitId: 'class-cart' }] },
      { id: 'trace-cart', placeId: 'cart-shed', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['cart-manifest', 'route-board'], stepsDone: ['confirm-batches'] }, effects: [{ kind: 'unlock-exit', exitId: 'cart-wheel' }] },
      { id: 'confirm-track', placeId: 'wheel-track', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['wheel-ruts', 'mud-sample'], stepsDone: ['trace-cart'] }, effects: [{ kind: 'unlock-exit', exitId: 'wheel-market' }] },
      { id: 'rule-out-sale', placeId: 'honey-stall', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['stall-book', 'stall-board'], stepsDone: ['confirm-track'] }, effects: [{ kind: 'unlock-exit', exitId: 'stall-print' }] },
      { id: 'recover-original', placeId: 'print-shop', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['press-copy', 'ink-pressure'], stepsDone: ['rule-out-sale'] }, effects: [{ kind: 'unlock-exit', exitId: 'print-press' }] },
      { id: 'file-correction', placeId: 'record-desk', conditions: { itemsHeld: ['evidence-folio'], cluesRevealed: ['delayed-transfer', 'clara-memo'], stepsDone: ['recover-original'] }, effects: [] },
      {
        id: 'hear-clara-out', placeId: 'village-hall',
        conditions: {}, effects: [], choiceId: 'clara-trust',
      },
      {
        id: 'keep-to-records', placeId: 'village-hall',
        conditions: {}, effects: [], choiceId: 'clara-trust',
      },
      {
        id: 'let-nell-explain', placeId: 'school-kitchen',
        conditions: { choicesMade: ['clara-trust'] },
        effects: [], choiceId: 'transfer-handling',
      },
      {
        id: 'ask-nell-record-facts', placeId: 'school-kitchen',
        conditions: { choicesMade: ['clara-trust'] },
        effects: [], choiceId: 'transfer-handling',
      },
      {
        id: 'give-clara-room', placeId: 'cobb-study',
        conditions: {
          stepsDone: ['recover-original'],
          choicesMade: ['clara-trust', 'transfer-handling'],
        },
        effects: [], choiceId: 'clara-treatment',
      },
      {
        id: 'keep-correction-formal', placeId: 'cobb-study',
        conditions: {
          stepsDone: ['recover-original'],
          choicesMade: ['clara-trust', 'transfer-handling'],
        },
        effects: [], choiceId: 'clara-treatment',
      },
    ],
    goal: {
      placeId: 'record-desk',
      conditions: { stepsDone: ['compare-tally', 'confirm-dispatch', 'confirm-weight', 'confirm-seals', 'trace-school', 'account-school-use', 'confirm-batches', 'trace-cart', 'confirm-track', 'rule-out-sale', 'recover-original', 'file-correction'] },
    },
  },
} as const satisfies ContentPack;

const alteredLedgerLong: FixedAdventure = {
  id: 'altered-ledger-long',
  shareWord: 'alteredledger-long',
  settings: {
    length: 'long',
    genre: 'cosy-mystery',
    catalogueId: 'altered-ledger-long',
  },
  pack: alteredLedgerLongPack,
  world: worldFor(alteredLedgerLongPack),
  plot: alteredLedgerLongPack.plots[0],
  proof: {
    facts: [
      { id: 'pantry-count-fourteen', claim: 'Fourteen was the number left in the pantry, not the delivery total.', sourceStepId: 'compare-tally', entityRefs: [{ kind: 'place', id: 'pantry-office' }, { kind: 'clue', id: 'official-tally' }, { kind: 'clue', id: 'shelf-count' }] },
      { id: 'dispatch-count-eighteen', claim: 'Idris Bloom sent eighteen sealed jars.', sourceStepId: 'confirm-dispatch', entityRefs: [{ kind: 'place', id: 'bee-yard' }, { kind: 'character', id: 'idris' }, { kind: 'clue', id: 'dispatch-sheet' }] },
      { id: 'weight-count-eighteen', claim: 'Orla Scale independently weighed eighteen full jars.', sourceStepId: 'confirm-weight', entityRefs: [{ kind: 'place', id: 'weighing-room' }, { kind: 'character', id: 'orla' }, { kind: 'clue', id: 'weight-docket' }] },
      { id: 'seal-count-eighteen', claim: 'Kit Stamp accounted for eighteen consecutive sealed jars.', sourceStepId: 'confirm-seals', entityRefs: [{ kind: 'place', id: 'seal-station' }, { kind: 'character', id: 'kit' }, { kind: 'clue', id: 'seal-roll' }] },
      { id: 'school-received-four', claim: 'Nell Mallow received four jars at the school kitchen.', sourceStepId: 'trace-school', entityRefs: [{ kind: 'place', id: 'school-kitchen' }, { kind: 'character', id: 'nell' }, { kind: 'clue', id: 'transfer-slip' }] },
      { id: 'school-used-four', claim: 'The school used all four transferred jars.', sourceStepId: 'account-school-use', entityRefs: [{ kind: 'place', id: 'school-pantry' }, { kind: 'clue', id: 'meal-ticket' }] },
      { id: 'class-used-four', claim: 'Tavi Spence’s four cooking batches account for one jar each.', sourceStepId: 'confirm-batches', entityRefs: [{ kind: 'place', id: 'cooking-classroom' }, { kind: 'character', id: 'tavi' }, { kind: 'clue', id: 'batch-plan' }] },
      { id: 'cart-divided-eighteen', claim: 'Pip Rook split eighteen jars into four for school and fourteen for the pantry.', sourceStepId: 'trace-cart', entityRefs: [{ kind: 'place', id: 'cart-shed' }, { kind: 'character', id: 'pip' }, { kind: 'clue', id: 'cart-manifest' }] },
      { id: 'track-confirmed-route', claim: 'The dated wheel track confirms the school stop before the pantry count.', sourceStepId: 'confirm-track', entityRefs: [{ kind: 'place', id: 'wheel-track' }, { kind: 'clue', id: 'wheel-ruts' }, { kind: 'clue', id: 'mud-sample' }] },
      { id: 'market-no-sale', claim: 'Ada Purl’s independent market records show no honey sale.', sourceStepId: 'rule-out-sale', entityRefs: [{ kind: 'place', id: 'honey-stall' }, { kind: 'character', id: 'ada' }, { kind: 'clue', id: 'stall-book' }] },
      { id: 'original-total-eighteen', claim: 'Bram Quill preserved an original total of eighteen before Clara wrote fourteen over it.', sourceStepId: 'recover-original', entityRefs: [{ kind: 'place', id: 'print-shop' }, { kind: 'character', id: 'bram' }, { kind: 'clue', id: 'press-copy' }] },
      { id: 'clara-corrected-record', claim: 'Clara changed the total to fourteen to match the pantry shelf because the school transfer form reached her late, and you filed the full correction.', sourceStepId: 'file-correction', entityRefs: [{ kind: 'place', id: 'record-desk' }, { kind: 'character', id: 'clara' }, { kind: 'clue', id: 'delayed-transfer' }, { kind: 'clue', id: 'clara-memo' }] },
    ],
    consequenceFacts: [
      {
        id: 'clara-room-given-long',
        claim: 'Clara is thanked for explaining the delayed transfer and is given a clear place in the final filing.',
        sourceStepId: 'give-clara-room',
        entityRefs: [{ kind: 'character', id: 'clara' }],
      },
      {
        id: 'clara-formal-correction-long',
        claim: 'Clara completes the correction through the usual record checks, with every delivery stage kept explicit.',
        sourceStepId: 'keep-correction-formal',
        entityRefs: [{ kind: 'character', id: 'clara' }],
      },
    ],
    storyPurpose: {
      text: 'Explain why the records give different counts for one honey delivery.',
      factIds: ['pantry-count-fourteen', 'dispatch-count-eighteen', 'weight-count-eighteen', 'seal-count-eighteen', 'school-received-four', 'school-used-four', 'class-used-four', 'cart-divided-eighteen', 'track-confirmed-route', 'market-no-sale', 'original-total-eighteen', 'clara-corrected-record'],
    },
    objective: {
      text: 'Compare the delivery, school, cart and print records, then prove what the pantry total should say.',
      factIds: ['pantry-count-fourteen', 'dispatch-count-eighteen', 'weight-count-eighteen', 'seal-count-eighteen', 'school-received-four', 'school-used-four', 'class-used-four', 'cart-divided-eighteen', 'track-confirmed-route', 'market-no-sale', 'original-total-eighteen', 'clara-corrected-record'],
    },
    ending: linkEndingProof('ledger-set-right-long', [
      { prose: { kind: 'character', id: 'idris' }, factIds: ['dispatch-count-eighteen'] },
      { prose: ' sent eighteen honey jars. ', factIds: ['dispatch-count-eighteen'] },
      { prose: { kind: 'character', id: 'orla' }, factIds: ['weight-count-eighteen'] },
      { prose: ' and ', factIds: ['weight-count-eighteen', 'seal-count-eighteen'] },
      { prose: { kind: 'character', id: 'kit' }, factIds: ['seal-count-eighteen'] },
      { prose: ' independently confirm the full load. ', factIds: ['weight-count-eighteen', 'seal-count-eighteen'] },
      { prose: { kind: 'character', id: 'nell' }, factIds: ['school-received-four'] },
      { prose: ' and ', factIds: ['school-received-four', 'school-used-four', 'class-used-four'] },
      { prose: { kind: 'character', id: 'tavi' }, factIds: ['class-used-four'] },
      { prose: ' account for the four jars used at the school. ', factIds: ['school-received-four', 'school-used-four', 'class-used-four'] },
      { prose: { kind: 'character', id: 'pip' }, factIds: ['cart-divided-eighteen', 'track-confirmed-route'] },
      { prose: ' records the divided route, while ', factIds: ['cart-divided-eighteen', 'track-confirmed-route'] },
      { prose: { kind: 'character', id: 'ada' }, factIds: ['market-no-sale'] },
      { prose: ' proves there was no market sale. ', factIds: ['market-no-sale'] },
      { prose: { kind: 'character', id: 'bram' }, factIds: ['original-total-eighteen'] },
      { prose: ' preserved ', factIds: ['original-total-eighteen'] },
      { prose: { kind: 'clue', id: 'press-copy' }, factIds: ['original-total-eighteen'] },
      { prose: ' with the original total of eighteen. ', factIds: ['original-total-eighteen'] },
      { prose: { kind: 'character', id: 'clara' }, factIds: ['clara-corrected-record'] },
      { prose: ' changed the ', factIds: ['clara-corrected-record', 'pantry-count-fourteen'] },
      { prose: { kind: 'clue', id: 'official-tally' }, factIds: ['clara-corrected-record', 'pantry-count-fourteen'] },
      {
        prose: ' to fourteen to match the pantry shelf because the school transfer form reached her late. The correction proves that eighteen jars left the bee yard, four went to the school, and fourteen stayed at the pantry. You file the full delivery record and the missing transfer.',
        factIds: [
          'pantry-count-fourteen', 'dispatch-count-eighteen', 'school-received-four',
          'cart-divided-eighteen', 'track-confirmed-route', 'market-no-sale',
          'original-total-eighteen', 'clara-corrected-record',
        ],
      },
    ]),
    endingVariants: [
      linkEndingProof('ledger-set-right-long-room', [
        { prose: { kind: 'character', id: 'idris' }, factIds: ['dispatch-count-eighteen'] },
        { prose: ' sent eighteen honey jars. ', factIds: ['dispatch-count-eighteen'] },
        { prose: { kind: 'character', id: 'orla' }, factIds: ['weight-count-eighteen'] },
        { prose: ' and ', factIds: ['weight-count-eighteen', 'seal-count-eighteen'] },
        { prose: { kind: 'character', id: 'kit' }, factIds: ['seal-count-eighteen'] },
        { prose: ' independently confirm the full load. ', factIds: ['weight-count-eighteen', 'seal-count-eighteen'] },
        { prose: { kind: 'character', id: 'nell' }, factIds: ['school-received-four'] },
        { prose: ' and ', factIds: ['school-received-four', 'school-used-four', 'class-used-four'] },
        { prose: { kind: 'character', id: 'tavi' }, factIds: ['class-used-four'] },
        { prose: ' account for the four jars used at the school. ', factIds: ['school-received-four', 'school-used-four', 'class-used-four'] },
        { prose: { kind: 'character', id: 'pip' }, factIds: ['cart-divided-eighteen', 'track-confirmed-route'] },
        { prose: ' records the divided route, while ', factIds: ['cart-divided-eighteen', 'track-confirmed-route'] },
        { prose: { kind: 'character', id: 'ada' }, factIds: ['market-no-sale'] },
        { prose: ' proves there was no market sale. ', factIds: ['market-no-sale'] },
        { prose: { kind: 'character', id: 'bram' }, factIds: ['original-total-eighteen'] },
        { prose: ' preserved ', factIds: ['original-total-eighteen'] },
        { prose: { kind: 'clue', id: 'press-copy' }, factIds: ['original-total-eighteen'] },
        { prose: ' with the original total of eighteen. ', factIds: ['original-total-eighteen'] },
        { prose: { kind: 'character', id: 'clara' }, factIds: ['clara-corrected-record'] },
        { prose: ' changed the ', factIds: ['clara-corrected-record', 'pantry-count-fourteen'] },
        { prose: { kind: 'clue', id: 'official-tally' }, factIds: ['clara-corrected-record', 'pantry-count-fourteen'] },
        {
          prose: ' to fourteen to match the pantry shelf because the school transfer form reached her late. The correction proves that eighteen jars left the bee yard, four went to the school, and fourteen stayed at the pantry. You file the full delivery record and the missing transfer.',
          factIds: [
            'pantry-count-fourteen', 'dispatch-count-eighteen', 'school-received-four',
            'cart-divided-eighteen', 'track-confirmed-route', 'market-no-sale',
            'original-total-eighteen', 'clara-corrected-record',
          ],
        },
        {
          prose: ' Clara is thanked for explaining the delayed transfer and is given a clear place in the final filing.',
          factIds: ['clara-room-given-long'],
        },
      ]),
      linkEndingProof('ledger-set-right-long-formal', [
        { prose: { kind: 'character', id: 'idris' }, factIds: ['dispatch-count-eighteen'] },
        { prose: ' sent eighteen honey jars. ', factIds: ['dispatch-count-eighteen'] },
        { prose: { kind: 'character', id: 'orla' }, factIds: ['weight-count-eighteen'] },
        { prose: ' and ', factIds: ['weight-count-eighteen', 'seal-count-eighteen'] },
        { prose: { kind: 'character', id: 'kit' }, factIds: ['seal-count-eighteen'] },
        { prose: ' independently confirm the full load. ', factIds: ['weight-count-eighteen', 'seal-count-eighteen'] },
        { prose: { kind: 'character', id: 'nell' }, factIds: ['school-received-four'] },
        { prose: ' and ', factIds: ['school-received-four', 'school-used-four', 'class-used-four'] },
        { prose: { kind: 'character', id: 'tavi' }, factIds: ['class-used-four'] },
        { prose: ' account for the four jars used at the school. ', factIds: ['school-received-four', 'school-used-four', 'class-used-four'] },
        { prose: { kind: 'character', id: 'pip' }, factIds: ['cart-divided-eighteen', 'track-confirmed-route'] },
        { prose: ' records the divided route, while ', factIds: ['cart-divided-eighteen', 'track-confirmed-route'] },
        { prose: { kind: 'character', id: 'ada' }, factIds: ['market-no-sale'] },
        { prose: ' proves there was no market sale. ', factIds: ['market-no-sale'] },
        { prose: { kind: 'character', id: 'bram' }, factIds: ['original-total-eighteen'] },
        { prose: ' preserved ', factIds: ['original-total-eighteen'] },
        { prose: { kind: 'clue', id: 'press-copy' }, factIds: ['original-total-eighteen'] },
        { prose: ' with the original total of eighteen. ', factIds: ['original-total-eighteen'] },
        { prose: { kind: 'character', id: 'clara' }, factIds: ['clara-corrected-record'] },
        { prose: ' changed the ', factIds: ['clara-corrected-record', 'pantry-count-fourteen'] },
        { prose: { kind: 'clue', id: 'official-tally' }, factIds: ['clara-corrected-record', 'pantry-count-fourteen'] },
        {
          prose: ' to fourteen to match the pantry shelf because the school transfer form reached her late. The correction proves that eighteen jars left the bee yard, four went to the school, and fourteen stayed at the pantry. You file the full delivery record and the missing transfer.',
          factIds: [
            'pantry-count-fourteen', 'dispatch-count-eighteen', 'school-received-four',
            'cart-divided-eighteen', 'track-confirmed-route', 'market-no-sale',
            'original-total-eighteen', 'clara-corrected-record',
          ],
        },
        {
          prose: ' Clara completes the correction through the usual record checks, with every delivery stage kept explicit.',
          factIds: ['clara-formal-correction-long'],
        },
      ]),
    ],
  },
};

/** Fixed short, medium and long runs for the altered-ledger Scenario bundle. */
export const alteredRecordAdventures: readonly FixedAdventure[] = [
  alteredLedgerShort,
  alteredLedgerMedium,
  alteredLedgerLong,
];
