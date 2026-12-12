import type { AdventureGenre, AdventureLength, AdventureSettings } from './adventure-settings';
import type { AdventureWorld } from './adventure-world';
import type { ContentPack, EntityReference, PlotStructure } from './content/format';
import { createDisruptedEventAdventures } from './fixed-disrupted-event';
import { falseAccusationAdventures } from './content/false-accusation';
import { hiddenMotiveAdventures } from './content/hidden-motive-adventures';
import { checkWinnability, validateWorld } from './winnability';
import { alteredRecordAdventures } from './content/altered-record';
import { linkEndingProof, type AdventureEndingProof } from './adventure-proof';

/** A stable machine ID for one complete fixed Adventure. */
export type FixedAdventureId =
  | 'silver-teapot-short'
  | 'silver-teapot-medium'
  | 'silver-teapot-long'
  | 'disrupted-event-short'
  | 'disrupted-event-medium'
  | 'disrupted-event-long'
  | 'false-accusation-short'
  | 'false-accusation-medium'
  | 'false-accusation-long'
  | 'bramble-bell-short'
  | 'bramble-bell-medium'
  | 'bramble-bell-long'
  | 'altered-ledger-short'
  | 'altered-ledger-medium'
  | 'altered-ledger-long';

/** A Story fact supported by one explicit player-completed step. */
export interface AdventureStoryFact {
  readonly id: string;
  readonly claim: string;
  readonly sourceStepId: string;
  /** Named content entities established by this fact and reachable in the run. */
  readonly entityRefs?: readonly EntityReference[];
}

/** A player-facing claim and the Story facts that support it. */
export interface AdventureClaim {
  readonly text: string;
  readonly factIds: readonly string[];
}

/** The proof that connects an authored route to its Story claims. */
export interface AdventureProof {
  readonly facts: readonly AdventureStoryFact[];
  readonly storyPurpose: AdventureClaim;
  readonly objective: AdventureClaim;
  readonly ending: AdventureEndingProof;
}

/** One complete fixed Adventure from the authored catalogue. */
export interface FixedAdventure {
  readonly id: FixedAdventureId;
  readonly shareWord: string;
  readonly settings: AdventureSettings;
  readonly pack: ContentPack;
  readonly world: AdventureWorld;
  readonly plot: PlotStructure;
  readonly proof: AdventureProof;
}

const silverTeapotSettings: AdventureSettings = {
  seed: 0,
  length: 'short',
  genre: 'cosy-mystery',
  catalogueId: 'silver-teapot-short',
};

const silverTeapotPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-green',
  places: [
    { id: 'village-green', name: 'Village green', description: ['Bunting droops over an empty silver stand. Mrs Finch tries to look calm.'] },
    { id: 'tea-room', name: 'Primrose tea room', description: ['Mabel keeps polishing a teaspoon that is already very shiny.'] },
    { id: 'library', name: 'Lending library', description: ['A fete register lies open beside a neat stack of returned books.'] },
    { id: 'post-office', name: 'Post office', description: ['A repair ticket waits in the tray marked for collection.'] },
    { id: 'antique-shop', name: 'Bramble antique shop', description: ['Mr Pells is polishing the shop bell, although it has no tarnish.'] },
    { id: 'potting-shed', name: 'Allotment potting shed', description: ['A locked cupboard sits under a sign that says “clean tools only”.'] },
    { id: 'garden-path', name: 'Garden path', description: ['Wheelbarrows track a clear route between the allotments and the fete.'] },
    { id: 'fete-tent', name: 'Fete tent', description: ['A place has been left for the Silver Teapot beside the prize rosettes.'] },
  ],
  exits: [
    { id: 'green-tea-room', fromPlaceId: 'village-green', toPlaceId: 'tea-room', locked: false },
    { id: 'tea-room-green', fromPlaceId: 'tea-room', toPlaceId: 'village-green', locked: false },
    { id: 'green-library', fromPlaceId: 'village-green', toPlaceId: 'library', locked: false },
    { id: 'library-green', fromPlaceId: 'library', toPlaceId: 'village-green', locked: false },
    { id: 'library-post', fromPlaceId: 'library', toPlaceId: 'post-office', locked: false },
    { id: 'post-library', fromPlaceId: 'post-office', toPlaceId: 'library', locked: false },
    { id: 'post-antiques', fromPlaceId: 'post-office', toPlaceId: 'antique-shop', locked: false },
    { id: 'antiques-post', fromPlaceId: 'antique-shop', toPlaceId: 'post-office', locked: false },
    { id: 'antiques-shed', fromPlaceId: 'antique-shop', toPlaceId: 'potting-shed', locked: false },
    { id: 'shed-antiques', fromPlaceId: 'potting-shed', toPlaceId: 'antique-shop', locked: false },
    { id: 'shed-path', fromPlaceId: 'potting-shed', toPlaceId: 'garden-path', locked: false },
    { id: 'path-shed', fromPlaceId: 'garden-path', toPlaceId: 'potting-shed', locked: false },
    { id: 'path-tent', fromPlaceId: 'garden-path', toPlaceId: 'fete-tent', locked: false },
    { id: 'tent-path', fromPlaceId: 'fete-tent', toPlaceId: 'garden-path', locked: false },
  ],
  characters: [
    {
      id: 'finch', name: 'Mrs Finch', placeId: 'village-green',
      description: ['The fete organiser holds a clipboard like a small, stern shield.'],
      motive: ['She needs the teapot identified and returned without accusing the wrong villager.'],
      conversations: [
        { id: 'stand', label: 'The empty stand', aliases: ['teapot', 'stand'], response: ['The lender left a signed card. Find it, then check the reason before blaming anyone.'] },
      ],
    },
    {
      id: 'mabel', name: 'Mabel', placeId: 'tea-room',
      description: ['Mabel runs the tea room and remembers everyone’s usual order.'],
      motive: ['She borrowed the teapot to make sure it was safe for the fete.'],
      conversations: [
        { id: 'teapot', label: 'The teapot', aliases: ['silver teapot'], response: ['I signed for it, but the mark on the card is only half the story. The repair paper says why.'] },
      ],
    },
    {
      id: 'pells', name: 'Mr Pells', placeId: 'antique-shop',
      description: ['The repairer keeps receipts in one pocket and biscuits in the other.'],
      motive: ['He wants the repaired teapot returned to the fete, polished and with no fuss.'],
      conversations: [
        { id: 'repair', label: 'The repair', aliases: ['teapot', 'polish'], response: ['The spout was loose. I repaired it for Mabel, then asked her to put it in the clean cupboard.'] },
      ],
    },
  ],
  items: [
    { id: 'signed-card', placeId: 'library', name: 'Signed borrowing card', description: ['A card bearing Mabel’s bold signature and the date of the fete.'] },
    { id: 'repair-ticket', placeId: 'post-office', name: 'Repair ticket', description: ['A ticket naming Mabel and a loose spout on the Silver Teapot.'] },
    { id: 'cupboard-key', placeId: 'antique-shop', name: 'Potting-shed key', description: ['A green cupboard key with “clean tools” scratched on its tag.'] },
    { id: 'silver-teapot', name: 'Silver Teapot', description: ['The polished fete teapot, now warm from the sun and sound at the spout.'] },
  ],
  clues: [
    { id: 'tea-order', placeId: 'tea-room', name: 'Mabel’s tea order', text: ['Mabel’s handwriting on today’s order matches the borrowed-object card.'] },
    { id: 'polish-sample', placeId: 'antique-shop', name: 'Polish sample', text: ['A clean spout and the matching ticket show the teapot was repaired, not stolen.'] },
    { id: 'cupboard-note', placeId: 'potting-shed', name: 'Cupboard note', text: ['The note says: repaired teapot, left in the clean cupboard for the fete helpers.'] },
  ],
  puzzles: [
    {
      id: 'prove-borrower', placeId: 'tea-room', family: 'compare-clues',
      prompt: ['Compare the signed card with the tea order to prove who borrowed the teapot.'],
      completion: ['The handwriting matches. Mabel signed for the Silver Teapot.'],
    },
    {
      id: 'prove-reason', placeId: 'antique-shop', family: 'compare-clues',
      prompt: ['Use the repair ticket to explain why Mabel borrowed the teapot.'],
      completion: ['Mabel borrowed it because its loose spout needed repairing before the fete.'],
    },
    {
      id: 'find-teapot', placeId: 'potting-shed', family: 'use-item',
      prompt: ['Open the clean cupboard with the shed key.'],
      completion: ['The cupboard opens. The Silver Teapot waits inside, repaired and polished.'],
    },
    {
      id: 'return-teapot', placeId: 'fete-tent', family: 'use-item',
      prompt: ['Return the Silver Teapot to its stand.'],
      completion: ['You put the Silver Teapot on its stand. The fete can begin without a whisper of theft.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'silver-teapot-short', name: 'The Silver Teapot Mystery',
      introduction: ['The Silver Teapot has vanished before the village fete. Mrs Finch asks you to prove who borrowed it, find why, recover it and return it before the judging begins.'],
      lengths: {
        short: {
          placeIds: ['village-green', 'tea-room', 'library', 'post-office', 'antique-shop', 'potting-shed', 'garden-path', 'fete-tent'],
          requiredStepIds: ['prove-borrower', 'prove-reason', 'find-teapot', 'return-teapot'],
        },
        medium: { placeIds: [], requiredStepIds: [] },
        long: { placeIds: [], requiredStepIds: [] },
      },
      dependencies: {
        'prove-borrower': [],
        'prove-reason': ['prove-borrower'],
        'find-teapot': ['prove-reason'],
        'return-teapot': ['find-teapot'],
      },
      endingIds: ['teapot-returned'],
    },
  ],
  endings: [
    {
      id: 'teapot-returned',
      conditions: {},
      text: ['Mabel borrowed the Silver Teapot to repair its loose spout. You found it in the clean cupboard and returned it to the fete stand. Mrs Finch opens the judging, while Mabel earns a scone for being honest.'],
    },
  ],
  solution: {
    steps: [
      { id: 'prove-borrower', placeId: 'tea-room', conditions: { itemsHeld: ['signed-card'], cluesRevealed: ['tea-order'] }, effects: [] },
      { id: 'prove-reason', placeId: 'antique-shop', conditions: { itemsHeld: ['repair-ticket'], cluesRevealed: ['polish-sample'], stepsDone: ['prove-borrower'] }, effects: [] },
      { id: 'find-teapot', placeId: 'potting-shed', conditions: { itemsHeld: ['cupboard-key'], cluesRevealed: ['cupboard-note'], stepsDone: ['prove-reason'] }, effects: [{ kind: 'give-item', itemId: 'silver-teapot' }] },
      { id: 'return-teapot', placeId: 'fete-tent', conditions: { itemsHeld: ['silver-teapot'], stepsDone: ['find-teapot'] }, effects: [] },
    ],
    goal: {
      placeId: 'fete-tent',
      conditions: { stepsDone: ['prove-borrower', 'prove-reason', 'find-teapot', 'return-teapot'] },
    },
  },
} as const satisfies ContentPack;

const silverTeapotWorld: AdventureWorld = {
  startPlaceId: silverTeapotPack.startPlaceId,
  places: silverTeapotPack.places.map(({ id }) => ({ id })),
  exits: silverTeapotPack.exits,
  items: silverTeapotPack.items.map(({ id, ...item }) =>
    'placeId' in item ? { id, placeId: item.placeId } : { id }),
  clues: silverTeapotPack.clues.map(({ id, ...clue }) =>
    'placeId' in clue ? { id, placeId: clue.placeId } : { id }),
  solution: silverTeapotPack.solution,
};

const silverTeapot: FixedAdventure = {
  id: 'silver-teapot-short',
  shareWord: 'silverteapotshort',
  settings: silverTeapotSettings,
  pack: silverTeapotPack,
  world: silverTeapotWorld,
  plot: silverTeapotPack.plots[0],
  proof: {
    facts: [
      { id: 'mabel-borrowed', claim: 'Mabel borrowed the Silver Teapot.', sourceStepId: 'prove-borrower' },
      { id: 'spout-repair', claim: 'Mabel borrowed it to repair its loose spout.', sourceStepId: 'prove-reason' },
      { id: 'teapot-found', claim: 'The player found the repaired Silver Teapot.', sourceStepId: 'find-teapot' },
      { id: 'teapot-returned', claim: 'The player returned the Silver Teapot to the fete, so Mrs Finch opens the judging.', sourceStepId: 'return-teapot' },
    ],
    storyPurpose: {
      text: 'Resolve who borrowed the Silver Teapot, why, and its whereabouts.',
      factIds: ['mabel-borrowed', 'spout-repair', 'teapot-found', 'teapot-returned'],
    },
    objective: {
      text: 'Prove who borrowed the Silver Teapot and why, find it and return it.',
      factIds: ['mabel-borrowed', 'spout-repair', 'teapot-found', 'teapot-returned'],
    },
    ending: linkEndingProof(
      'teapot-returned',
      'Mabel borrowed the Silver Teapot to repair its loose spout. You found it in the clean cupboard and returned it to the fete stand. Mrs Finch opens the judging, while Mabel earns a scone for being honest.',
      ['mabel-borrowed', 'spout-repair', 'teapot-found', 'teapot-returned'],
    ),
  },
};

const silverTeapotMediumSettings: AdventureSettings = {
  seed: 0,
  length: 'medium',
  genre: 'cosy-mystery',
  catalogueId: 'silver-teapot-medium',
};

const silverTeapotMediumPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-green',
  places: [
    { id: 'village-green', name: 'Village green', description: ['Bunting sags above an empty silver stand. Mrs Finch holds a clipboard with both hands.'] },
    { id: 'library', name: 'Lending library', description: ['The borrowing desk has the fete record open at today’s page.'] },
    { id: 'tea-room', name: 'Primrose tea room', description: ['Mabel polishes the same teaspoon with heroic patience. A handwritten order waits nearby.'] },
    { id: 'market-stall', name: 'Market stall', description: ['A rumour card claims the Silver Teapot is bound for auction. Ada says rumours are priced cheaply.'] },
    { id: 'auction-room', name: 'Old auction room', description: ['The sale ledger is open, with every lot numbered and checked by hand.'] },
    { id: 'post-office', name: 'Post office', description: ['A repair label sits in the collection tray beside a red pencil.'] },
    { id: 'workshop', name: 'Pells’ repair workshop', description: ['A loose-spout model and a careful repair mark sit on the workbench.'] },
    { id: 'parish-hall', name: 'Parish hall', description: ['The fete handover book records where each large item travelled.'] },
    { id: 'delivery-yard', name: 'Delivery yard', description: ['A helper’s route board links the repair workshop to the allotments.'] },
    { id: 'flower-stall', name: 'Flower stall', description: ['A paper storage tag is tucked between the rosettes, with a green ribbon still attached.'] },
    { id: 'allotment', name: 'Village allotment', description: ['Fresh wheel tracks stop at the clean cupboard, and the plot book records one careful delivery.'] },
    { id: 'potting-shed', name: 'Allotment potting shed', description: ['A green key hangs below a label that says “fete cupboard”.'] },
    { id: 'clean-cupboard', name: 'Clean cupboard', description: ['The padlocked cupboard carries a card saying that repaired silver belongs inside.'] },
    { id: 'display-table', name: 'Display table', description: ['An inspection stamp waits beside the judges’ checklist for returned silver.'] },
    { id: 'judging-tent', name: 'Judging tent', description: ['The genuine teapot mark is pictured on the judges’ card, ready for a final check.'] },
    { id: 'fete-tent', name: 'Fete tent', description: ['The empty stand has a velvet outline exactly the size of the Silver Teapot.'] },
  ],
  exits: [
    { id: 'green-library', fromPlaceId: 'village-green', toPlaceId: 'library', locked: false },
    { id: 'library-green', fromPlaceId: 'library', toPlaceId: 'village-green', locked: false },
    { id: 'library-tea-room', fromPlaceId: 'library', toPlaceId: 'tea-room', locked: false },
    { id: 'tea-room-library', fromPlaceId: 'tea-room', toPlaceId: 'library', locked: false },
    { id: 'tea-room-market', fromPlaceId: 'tea-room', toPlaceId: 'market-stall', locked: true },
    { id: 'market-tea-room', fromPlaceId: 'market-stall', toPlaceId: 'tea-room', locked: false },
    { id: 'market-auction', fromPlaceId: 'market-stall', toPlaceId: 'auction-room', locked: false },
    { id: 'auction-market', fromPlaceId: 'auction-room', toPlaceId: 'market-stall', locked: false },
    { id: 'auction-post', fromPlaceId: 'auction-room', toPlaceId: 'post-office', locked: true },
    { id: 'post-auction', fromPlaceId: 'post-office', toPlaceId: 'auction-room', locked: false },
    { id: 'post-workshop', fromPlaceId: 'post-office', toPlaceId: 'workshop', locked: false },
    { id: 'workshop-post', fromPlaceId: 'workshop', toPlaceId: 'post-office', locked: false },
    { id: 'workshop-hall', fromPlaceId: 'workshop', toPlaceId: 'parish-hall', locked: true },
    { id: 'hall-workshop', fromPlaceId: 'parish-hall', toPlaceId: 'workshop', locked: false },
    { id: 'hall-yard', fromPlaceId: 'parish-hall', toPlaceId: 'delivery-yard', locked: false },
    { id: 'yard-hall', fromPlaceId: 'delivery-yard', toPlaceId: 'parish-hall', locked: false },
    { id: 'yard-flowers', fromPlaceId: 'delivery-yard', toPlaceId: 'flower-stall', locked: true },
    { id: 'flowers-yard', fromPlaceId: 'flower-stall', toPlaceId: 'delivery-yard', locked: false },
    { id: 'flowers-allotment', fromPlaceId: 'flower-stall', toPlaceId: 'allotment', locked: false },
    { id: 'allotment-flowers', fromPlaceId: 'allotment', toPlaceId: 'flower-stall', locked: false },
    { id: 'allotment-shed', fromPlaceId: 'allotment', toPlaceId: 'potting-shed', locked: true },
    { id: 'shed-allotment', fromPlaceId: 'potting-shed', toPlaceId: 'allotment', locked: false },
    { id: 'shed-cupboard', fromPlaceId: 'potting-shed', toPlaceId: 'clean-cupboard', locked: false },
    { id: 'cupboard-shed', fromPlaceId: 'clean-cupboard', toPlaceId: 'potting-shed', locked: false },
    { id: 'cupboard-display', fromPlaceId: 'clean-cupboard', toPlaceId: 'display-table', locked: true },
    { id: 'display-cupboard', fromPlaceId: 'display-table', toPlaceId: 'clean-cupboard', locked: false },
    { id: 'display-judging', fromPlaceId: 'display-table', toPlaceId: 'judging-tent', locked: false },
    { id: 'judging-display', fromPlaceId: 'judging-tent', toPlaceId: 'display-table', locked: false },
    { id: 'judging-fete', fromPlaceId: 'judging-tent', toPlaceId: 'fete-tent', locked: true },
    { id: 'fete-judging', fromPlaceId: 'fete-tent', toPlaceId: 'judging-tent', locked: false },
  ],
  characters: [
    {
      id: 'finch', name: 'Mrs Finch', placeId: 'village-green',
      description: ['The organiser wants facts, not a dramatic accusation.'],
      motive: ['She needs the genuine teapot returned before the judges reach its stand.'],
      conversations: [
        { id: 'rumour', label: 'The sale rumour', aliases: ['auction', 'rumour'], response: ['I heard it too. Check the auction record before deciding that someone sold the teapot.'] },
      ],
    },
    {
      id: 'mabel', name: 'Mabel', placeId: 'tea-room',
      description: ['Mabel runs the tea room and admits the borrowed-object card looks like her writing.'],
      motive: ['She wants the repair checked and her good intention understood.'],
      conversations: [
        { id: 'borrow', label: 'The borrowing card', aliases: ['teapot', 'card'], response: ['That is my signature. I took the teapot for its loose spout, not to keep it.'] },
      ],
    },
    {
      id: 'pells', name: 'Mr Pells', placeId: 'workshop',
      description: ['The repairer keeps his tools tidy and his explanations short.'],
      motive: ['He wants to show exactly what he repaired and where the helper took it.'],
      conversations: [
        { id: 'repair', label: 'The repair', aliases: ['spout', 'teapot'], response: ['The collar was loose. I marked the sound repair, then handed the parcel to the fete helper.'] },
      ],
    },
    {
      id: 'ada', name: 'Ada', placeId: 'market-stall',
      description: ['Ada sells flowers and guards the village rumour budget with dry amusement.'],
      motive: ['She wants the loud auction story replaced by the actual paper trail.'],
      conversations: [
        { id: 'auction', label: 'The auction story', aliases: ['sale', 'rumour'], response: ['A rumour said the teapot was a secret lot. The auction room has the dull evidence either way.'] },
      ],
    },
  ],
  items: [
    { id: 'signed-card', placeId: 'library', name: 'Signed borrowing card', description: ['Mabel’s bold signature records the Silver Teapot loan.'] },
    { id: 'auction-slip', placeId: 'market-stall', name: 'Auction rumour slip', description: ['A pencilled note lists the teapot as a supposed secret lot.'] },
    { id: 'repair-label', placeId: 'post-office', name: 'Repair label', description: ['Mr Pells’ label says “loose spout collar” and names Mabel.'] },
    { id: 'handover-receipt', placeId: 'parish-hall', name: 'Handover receipt', description: ['A receipt records the repaired parcel leaving the workshop.'] },
    { id: 'storage-tag', placeId: 'flower-stall', name: 'Storage tag', description: ['A green-ribbon tag directs the repaired teapot to the allotment cupboard.'] },
    { id: 'cupboard-key', placeId: 'potting-shed', name: 'Cupboard key', description: ['A small green key fits the clean cupboard.'] },
    { id: 'inspection-stamp', placeId: 'display-table', name: 'Inspection stamp', description: ['The judges’ stamp approves a returned object once its maker’s mark is checked.'] },
    { id: 'silver-teapot', name: 'Silver Teapot', description: ['The genuine fete teapot, repaired neatly at the spout and warm from the cupboard.'] },
  ],
  clues: [
    { id: 'tea-order', placeId: 'tea-room', name: 'Handwritten tea order', text: ['Mabel’s loops and capital M match the borrowing card.'] },
    { id: 'sale-ledger', placeId: 'auction-room', name: 'Checked sale ledger', text: ['No teapot appears among the lots, and the secret-lot line is crossed out.'] },
    { id: 'repair-mark', placeId: 'workshop', name: 'Repair mark', text: ['The mark matches the loose collar named on the repair label.'] },
    { id: 'delivery-board', placeId: 'delivery-yard', name: 'Helper delivery board', text: ['The board places the repaired parcel in a fete helper’s trolley at noon.'] },
    { id: 'plot-book', placeId: 'allotment', name: 'Allotment plot book', text: ['The plot book says the helper stored the silver parcel in the clean cupboard.'] },
    { id: 'cupboard-card', placeId: 'clean-cupboard', name: 'Cupboard card', text: ['The card lists one repaired Silver Teapot and asks for it to go straight back to judging.'] },
    { id: 'genuine-mark', placeId: 'judging-tent', name: 'Genuine teapot mark', text: ['The recovered teapot’s maker’s mark matches the judges’ reference picture.'] },
  ],
  puzzles: [
    {
      id: 'prove-borrower', placeId: 'tea-room', family: 'compare-clues',
      prompt: ['Compare the signed borrowing card with Mabel’s tea order.'],
      completion: ['The handwriting matches. Mabel borrowed the teapot and signed for it.'],
    },
    {
      id: 'disprove-sale', placeId: 'auction-room', family: 'compare-clues',
      prompt: ['Use the auction slip against the checked sale ledger.'],
      completion: ['The teapot never entered the auction. The exciting sale story was only village gossip.'],
    },
    {
      id: 'prove-repair-need', placeId: 'workshop', family: 'compare-clues',
      prompt: ['Match the repair label to Mr Pells’ repair mark.'],
      completion: ['The loose spout collar explains the loan: Mabel arranged a practical repair before the fete.'],
    },
    {
      id: 'trace-handover', placeId: 'delivery-yard', family: 'compare-clues',
      prompt: ['Use the handover receipt to trace the repaired parcel on the route board.'],
      completion: ['The receipt and route board place the parcel in a fete helper’s trolley, not a buyer’s car.'],
    },
    {
      id: 'trace-storage', placeId: 'allotment', family: 'compare-clues',
      prompt: ['Match the storage tag to the allotment plot book.'],
      completion: ['The tag and book agree: the helper stored the repaired teapot in the clean cupboard.'],
    },
    {
      id: 'recover-teapot', placeId: 'clean-cupboard', family: 'use-item',
      prompt: ['Open the clean cupboard with the green key.'],
      completion: ['The cupboard opens. The repaired Silver Teapot waits inside, unhurt and very shiny.'],
    },
    {
      id: 'verify-teapot', placeId: 'judging-tent', family: 'compare-clues',
      prompt: ['Use the inspection stamp after checking the teapot’s maker’s mark.'],
      completion: ['The recovered object is the genuine Silver Teapot, repaired and ready for the judges.'],
    },
    {
      id: 'return-teapot', placeId: 'fete-tent', family: 'use-item',
      prompt: ['Return the inspected Silver Teapot to its stand.'],
      completion: ['You settle the teapot on its velvet outline. The missing-object mystery ends with a polite clink.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'silver-teapot-medium', name: 'The Silver Teapot and the Sale Rumour',
      introduction: ['The Silver Teapot has vanished before the fete, and two stories are spreading: Mabel borrowed it for a repair, while someone sold it behind everyone’s back. Mrs Finch asks you to follow both stories, prove the truth and return the real teapot before judging.'],
      lengths: {
        short: { placeIds: [], requiredStepIds: [] },
        medium: {
          placeIds: [
            'village-green', 'library', 'tea-room', 'market-stall', 'auction-room',
            'post-office', 'workshop', 'parish-hall', 'delivery-yard',
            'flower-stall', 'allotment', 'potting-shed', 'clean-cupboard',
            'display-table', 'judging-tent', 'fete-tent',
          ],
          requiredStepIds: [
            'prove-borrower', 'disprove-sale', 'prove-repair-need', 'trace-handover',
            'trace-storage', 'recover-teapot', 'verify-teapot', 'return-teapot',
          ],
        },
        long: { placeIds: [], requiredStepIds: [] },
      },
      dependencies: {
        'prove-borrower': [],
        'disprove-sale': ['prove-borrower'],
        'prove-repair-need': ['disprove-sale'],
        'trace-handover': ['prove-repair-need'],
        'trace-storage': ['trace-handover'],
        'recover-teapot': ['trace-storage'],
        'verify-teapot': ['recover-teapot'],
        'return-teapot': ['verify-teapot'],
      },
      endingIds: ['teapot-returned-medium'],
    },
  ],
  endings: [
    {
      id: 'teapot-returned-medium',
      conditions: {},
      text: ['Mabel signed for the teapot, but the auction rumour was wrong: Mr Pells repaired its loose collar, then a fete helper carried it to the allotment cupboard. You found and checked the genuine teapot, stamped it ready and returned it to its stand. The judging begins.'],
    },
  ],
  solution: {
    steps: [
      { id: 'prove-borrower', placeId: 'tea-room', conditions: { itemsHeld: ['signed-card'], cluesRevealed: ['tea-order'] }, effects: [{ kind: 'unlock-exit', exitId: 'tea-room-market' }] },
      { id: 'disprove-sale', placeId: 'auction-room', conditions: { itemsHeld: ['auction-slip'], cluesRevealed: ['sale-ledger'], stepsDone: ['prove-borrower'] }, effects: [{ kind: 'unlock-exit', exitId: 'auction-post' }] },
      { id: 'prove-repair-need', placeId: 'workshop', conditions: { itemsHeld: ['repair-label'], cluesRevealed: ['repair-mark'], stepsDone: ['disprove-sale'] }, effects: [{ kind: 'unlock-exit', exitId: 'workshop-hall' }] },
      { id: 'trace-handover', placeId: 'delivery-yard', conditions: { itemsHeld: ['handover-receipt'], cluesRevealed: ['delivery-board'], stepsDone: ['prove-repair-need'] }, effects: [{ kind: 'unlock-exit', exitId: 'yard-flowers' }] },
      { id: 'trace-storage', placeId: 'allotment', conditions: { itemsHeld: ['storage-tag'], cluesRevealed: ['plot-book'], stepsDone: ['trace-handover'] }, effects: [{ kind: 'unlock-exit', exitId: 'allotment-shed' }] },
      { id: 'recover-teapot', placeId: 'clean-cupboard', conditions: { itemsHeld: ['cupboard-key'], cluesRevealed: ['cupboard-card'], stepsDone: ['trace-storage'] }, effects: [{ kind: 'give-item', itemId: 'silver-teapot' }, { kind: 'unlock-exit', exitId: 'cupboard-display' }] },
      { id: 'verify-teapot', placeId: 'judging-tent', conditions: { itemsHeld: ['silver-teapot', 'inspection-stamp'], cluesRevealed: ['genuine-mark'], stepsDone: ['recover-teapot'] }, effects: [{ kind: 'unlock-exit', exitId: 'judging-fete' }] },
      { id: 'return-teapot', placeId: 'fete-tent', conditions: { itemsHeld: ['silver-teapot'], stepsDone: ['verify-teapot'] }, effects: [] },
    ],
    goal: {
      placeId: 'fete-tent',
      conditions: {
        stepsDone: [
          'prove-borrower', 'disprove-sale', 'prove-repair-need', 'trace-handover',
          'trace-storage', 'recover-teapot', 'verify-teapot', 'return-teapot',
        ],
      },
    },
  },
} as const satisfies ContentPack;

const silverTeapotMediumWorld: AdventureWorld = {
  startPlaceId: silverTeapotMediumPack.startPlaceId,
  places: silverTeapotMediumPack.places.map(({ id }) => ({ id })),
  exits: silverTeapotMediumPack.exits,
  items: silverTeapotMediumPack.items.map(({ id, ...item }) =>
    'placeId' in item ? { id, placeId: item.placeId } : { id }),
  clues: silverTeapotMediumPack.clues.map(({ id, ...clue }) =>
    'placeId' in clue ? { id, placeId: clue.placeId } : { id }),
  solution: silverTeapotMediumPack.solution,
};

const silverTeapotMedium: FixedAdventure = {
  id: 'silver-teapot-medium',
  shareWord: 'silverteapotmedium',
  settings: silverTeapotMediumSettings,
  pack: silverTeapotMediumPack,
  world: silverTeapotMediumWorld,
  plot: silverTeapotMediumPack.plots[0],
  proof: {
    facts: [
      { id: 'mabel-borrowed', claim: 'Mabel borrowed the Silver Teapot and signed for it.', sourceStepId: 'prove-borrower' },
      { id: 'sale-rumour-false', claim: 'The Silver Teapot never entered the auction.', sourceStepId: 'disprove-sale' },
      { id: 'repair-needed', claim: 'Mr Pells repaired the loose spout collar for Mabel.', sourceStepId: 'prove-repair-need' },
      { id: 'helper-handover', claim: 'A fete helper collected the repaired teapot from the workshop.', sourceStepId: 'trace-handover' },
      { id: 'cupboard-storage', claim: 'The helper stored the teapot in the allotment clean cupboard.', sourceStepId: 'trace-storage' },
      { id: 'teapot-recovered', claim: 'The player recovered the repaired Silver Teapot.', sourceStepId: 'recover-teapot' },
      { id: 'teapot-verified', claim: 'The recovered teapot is the genuine fete object and is ready for judging.', sourceStepId: 'verify-teapot' },
      { id: 'teapot-returned', claim: 'The player returned the teapot to the fete stand.', sourceStepId: 'return-teapot' },
    ],
    storyPurpose: {
      text: 'Separate the borrowing and sale stories, follow the repaired teapot, and restore it to the fete.',
      factIds: [
        'mabel-borrowed', 'sale-rumour-false', 'repair-needed', 'helper-handover',
        'cupboard-storage', 'teapot-recovered', 'teapot-verified', 'teapot-returned',
      ],
    },
    objective: {
      text: 'Prove who borrowed the teapot, settle the sale rumour, trace its repair and storage, then verify and return it.',
      factIds: [
        'mabel-borrowed', 'sale-rumour-false', 'repair-needed', 'helper-handover',
        'cupboard-storage', 'teapot-recovered', 'teapot-verified', 'teapot-returned',
      ],
    },
    ending: linkEndingProof(
      'teapot-returned-medium',
      'Mabel signed for the teapot, but the auction rumour was wrong: Mr Pells repaired its loose collar, then a fete helper carried it to the allotment cupboard. You found and checked the genuine teapot, stamped it ready and returned it to its stand. The judging begins.',
      [
        'mabel-borrowed', 'sale-rumour-false', 'repair-needed', 'helper-handover',
        'cupboard-storage', 'teapot-recovered', 'teapot-verified', 'teapot-returned',
      ],
    ),
  },
};

const silverTeapotLongSettings: AdventureSettings = {
  seed: 0,
  length: 'long',
  genre: 'cosy-mystery',
  catalogueId: 'silver-teapot-long',
};

const silverTeapotLongPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-green',
  places: [
    { id: 'village-green', name: 'Village green', description: ['The fete clock ticks over an empty silver stand. Three theories are already louder than the bandstand.'] },
    { id: 'library', name: 'Lending library', description: ['The fete borrowing register is open, and a card has been signed with a very determined hand.'] },
    { id: 'tea-room', name: 'Primrose tea room', description: ['Mabel places a handwritten tea order beside a tray of carefully innocent scones.'] },
    { id: 'bakery', name: 'Button bakery', description: ['Mrs Dallow keeps a signed witness note under the flour scale, where no gossip can eat it.'] },
    { id: 'parish-hall', name: 'Parish hall', description: ['The organiser’s rota names who approved each valuable object leaving the fete.'] },
    { id: 'post-office', name: 'Post office', description: ['A repair label waits with a red “urgent before judging” pencil circle.'] },
    { id: 'repair-workshop', name: 'Pells’ repair workshop', description: ['A drawing of the teapot’s loose spout hangs above Mr Pells’ neat tool rack.'] },
    { id: 'market-stall', name: 'Market stall', description: ['Ada’s rumour box contains one dramatic claim that the teapot went to auction. The box costs nothing.'] },
    { id: 'auction-room', name: 'Old auction room', description: ['The official sale ledger has tidy rows and one emphatic cancellation.'] },
    { id: 'courier-office', name: 'Village courier office', description: ['A repair intake docket names the parcel, its original seal and the time it arrived.'] },
    { id: 'repair-counter', name: 'Repair counter', description: ['The workshop log pairs intake dockets with the exact item placed on each bench.'] },
    { id: 'polishing-room', name: 'Polishing room', description: ['A completion seal rests beside a rack of cloths, all sorted by level of shine.'] },
    { id: 'inspection-bench', name: 'Inspection bench', description: ['The bench notes record a stable spout collar and a clean water test.'] },
    { id: 'antique-shop', name: 'Bramble antique shop', description: ['A maker’s sketch waits under glass, complete with the teapot’s odd crescent clasp.'] },
    { id: 'silver-archive', name: 'Silver archive', description: ['A reference sheet shows three small maker marks and firmly labels the genuine fete teapot.'] },
    { id: 'records-hall', name: 'Records hall', description: ['A signed handover slip lists the repaired parcel leaving the workshop for the fete helper.'] },
    { id: 'delivery-yard', name: 'Delivery yard', description: ['The helper board traces one trolley from the workshop gate to the allotments.'] },
    { id: 'flower-stall', name: 'Flower stall', description: ['A green storage tag is pinned between prize ribbons, still tied with its original string.'] },
    { id: 'allotment', name: 'Village allotment', description: ['The plot book records a silver parcel going into the clean cupboard at half past two.'] },
    { id: 'tool-shed', name: 'Allotment tool shed', description: ['A cupboard key hangs from a labelled hook under a sign saying “borrow, return, apologise”.'] },
    { id: 'clean-cupboard', name: 'Clean cupboard', description: ['A repaired-silver card is fixed inside the locked cupboard door. Something neat and heavy waits beyond it.'] },
    { id: 'judges-table', name: 'Judges’ table', description: ['The inspection stamp waits beside a reference card for the genuine teapot.'] },
    { id: 'judging-tent', name: 'Judging tent', description: ['A bright cloth marks the final inspection spot. The crowd has settled for this to be dull and conclusive.'] },
    { id: 'fete-tent', name: 'Fete tent', description: ['The empty stand has a velvet outline and a small note: “Return with evidence, please”.'] },
  ],
  exits: [
    { id: 'green-library', fromPlaceId: 'village-green', toPlaceId: 'library', locked: false },
    { id: 'library-green', fromPlaceId: 'library', toPlaceId: 'village-green', locked: false },
    { id: 'library-tea', fromPlaceId: 'library', toPlaceId: 'tea-room', locked: false },
    { id: 'tea-library', fromPlaceId: 'tea-room', toPlaceId: 'library', locked: false },
    { id: 'tea-bakery', fromPlaceId: 'tea-room', toPlaceId: 'bakery', locked: true },
    { id: 'bakery-tea', fromPlaceId: 'bakery', toPlaceId: 'tea-room', locked: false },
    { id: 'bakery-hall', fromPlaceId: 'bakery', toPlaceId: 'parish-hall', locked: false },
    { id: 'hall-bakery', fromPlaceId: 'parish-hall', toPlaceId: 'bakery', locked: false },
    { id: 'hall-post', fromPlaceId: 'parish-hall', toPlaceId: 'post-office', locked: true },
    { id: 'post-hall', fromPlaceId: 'post-office', toPlaceId: 'parish-hall', locked: false },
    { id: 'post-workshop', fromPlaceId: 'post-office', toPlaceId: 'repair-workshop', locked: false },
    { id: 'workshop-post', fromPlaceId: 'repair-workshop', toPlaceId: 'post-office', locked: false },
    { id: 'workshop-market', fromPlaceId: 'repair-workshop', toPlaceId: 'market-stall', locked: true },
    { id: 'market-workshop', fromPlaceId: 'market-stall', toPlaceId: 'repair-workshop', locked: false },
    { id: 'market-auction', fromPlaceId: 'market-stall', toPlaceId: 'auction-room', locked: false },
    { id: 'auction-market', fromPlaceId: 'auction-room', toPlaceId: 'market-stall', locked: false },
    { id: 'auction-courier', fromPlaceId: 'auction-room', toPlaceId: 'courier-office', locked: true },
    { id: 'courier-auction', fromPlaceId: 'courier-office', toPlaceId: 'auction-room', locked: false },
    { id: 'courier-counter', fromPlaceId: 'courier-office', toPlaceId: 'repair-counter', locked: false },
    { id: 'counter-courier', fromPlaceId: 'repair-counter', toPlaceId: 'courier-office', locked: false },
    { id: 'counter-polishing', fromPlaceId: 'repair-counter', toPlaceId: 'polishing-room', locked: true },
    { id: 'polishing-counter', fromPlaceId: 'polishing-room', toPlaceId: 'repair-counter', locked: false },
    { id: 'polishing-inspection', fromPlaceId: 'polishing-room', toPlaceId: 'inspection-bench', locked: false },
    { id: 'inspection-polishing', fromPlaceId: 'inspection-bench', toPlaceId: 'polishing-room', locked: false },
    { id: 'inspection-antique', fromPlaceId: 'inspection-bench', toPlaceId: 'antique-shop', locked: true },
    { id: 'antique-inspection', fromPlaceId: 'antique-shop', toPlaceId: 'inspection-bench', locked: false },
    { id: 'antique-archive', fromPlaceId: 'antique-shop', toPlaceId: 'silver-archive', locked: false },
    { id: 'archive-antique', fromPlaceId: 'silver-archive', toPlaceId: 'antique-shop', locked: false },
    { id: 'archive-records', fromPlaceId: 'silver-archive', toPlaceId: 'records-hall', locked: true },
    { id: 'records-archive', fromPlaceId: 'records-hall', toPlaceId: 'silver-archive', locked: false },
    { id: 'records-yard', fromPlaceId: 'records-hall', toPlaceId: 'delivery-yard', locked: false },
    { id: 'yard-records', fromPlaceId: 'delivery-yard', toPlaceId: 'records-hall', locked: false },
    { id: 'yard-flowers', fromPlaceId: 'delivery-yard', toPlaceId: 'flower-stall', locked: true },
    { id: 'flowers-yard', fromPlaceId: 'flower-stall', toPlaceId: 'delivery-yard', locked: false },
    { id: 'flowers-allotment', fromPlaceId: 'flower-stall', toPlaceId: 'allotment', locked: false },
    { id: 'allotment-flowers', fromPlaceId: 'allotment', toPlaceId: 'flower-stall', locked: false },
    { id: 'allotment-tools', fromPlaceId: 'allotment', toPlaceId: 'tool-shed', locked: true },
    { id: 'tools-allotment', fromPlaceId: 'tool-shed', toPlaceId: 'allotment', locked: false },
    { id: 'tools-cupboard', fromPlaceId: 'tool-shed', toPlaceId: 'clean-cupboard', locked: false },
    { id: 'cupboard-tools', fromPlaceId: 'clean-cupboard', toPlaceId: 'tool-shed', locked: false },
    { id: 'cupboard-judges', fromPlaceId: 'clean-cupboard', toPlaceId: 'judges-table', locked: true },
    { id: 'judges-cupboard', fromPlaceId: 'judges-table', toPlaceId: 'clean-cupboard', locked: false },
    { id: 'judges-judging', fromPlaceId: 'judges-table', toPlaceId: 'judging-tent', locked: false },
    { id: 'judging-judges', fromPlaceId: 'judging-tent', toPlaceId: 'judges-table', locked: false },
    { id: 'judging-fete', fromPlaceId: 'judging-tent', toPlaceId: 'fete-tent', locked: true },
    { id: 'fete-judging', fromPlaceId: 'fete-tent', toPlaceId: 'judging-tent', locked: false },
  ],
  characters: [
    {
      id: 'finch', name: 'Mrs Finch', placeId: 'village-green',
      description: ['The fete organiser has separated the gossip into three threateningly neat columns.'],
      motive: ['She needs every suspicion settled before the judges announce anything important.'],
      conversations: [
        { id: 'theories', label: 'The three theories', aliases: ['theories', 'rumours'], response: ['Theft, a secret sale, or a replacement. I would prefer one ordinary chain of receipts.'] },
      ],
    },
    {
      id: 'mabel', name: 'Mabel', placeId: 'tea-room',
      description: ['Mabel runs the tea room and looks worried in a way she insists is normal for carrying hot trays.'],
      motive: ['She borrowed the teapot with permission and wants that detail to survive the morning.'],
      conversations: [
        { id: 'loan', label: 'The loan', aliases: ['teapot', 'borrow'], response: ['Yes, I signed for it. Mrs Dallow witnessed Mrs Finch’s permission, then I arranged the repair.'] },
      ],
    },
    {
      id: 'pells', name: 'Mr Pells', placeId: 'repair-workshop',
      description: ['Mr Pells repairs silver, clocks and the village’s confidence, in descending order of certainty.'],
      motive: ['He wants the teapot’s full repair and handover trail to rule out a copy.'],
      conversations: [
        { id: 'repair', label: 'The repair trail', aliases: ['spout', 'repair'], response: ['We logged it in, fixed the collar, tested it, sealed it and handed it over. Paperwork is surprisingly exciting.'] },
      ],
    },
    {
      id: 'ada', name: 'Ada', placeId: 'market-stall',
      description: ['Ada keeps one flower bucket for bouquets and one for thoroughly unhelpful rumours.'],
      motive: ['She wants the sale and replacement stories checked, not repeated with better volume.'],
      conversations: [
        { id: 'rumour', label: 'The auction rumour', aliases: ['auction', 'sale'], response: ['It was entered as a secret lot, then crossed out. The ledger decides what happened, not my eyebrows.'] },
      ],
    },
    {
      id: 'tobin', name: 'Tobin', placeId: 'delivery-yard',
      description: ['The fete helper has a trolley, a route board and a very precise sense of time.'],
      motive: ['He wants the parcel’s route proved so nobody calls an ordinary cupboard mysterious.'],
      conversations: [
        { id: 'parcel', label: 'The parcel route', aliases: ['trolley', 'teapot'], response: ['I collected the sealed parcel, followed the board and stored it in the clean cupboard for judging.'] },
      ],
    },
  ],
  items: [
    { id: 'signed-card', placeId: 'library', name: 'Signed borrowing card', description: ['Mabel’s signature records the Silver Teapot loan.'] },
    { id: 'witness-note', placeId: 'bakery', name: 'Witness note', description: ['Mrs Dallow records Mrs Finch approving Mabel’s loan.'] },
    { id: 'repair-label', placeId: 'post-office', name: 'Repair label', description: ['The label names Mabel, the loose spout collar and Mr Pells’ workshop.'] },
    { id: 'auction-slip', placeId: 'market-stall', name: 'Auction rumour slip', description: ['A handwritten scrap claims the teapot was a secret sale lot.'] },
    { id: 'intake-docket', placeId: 'courier-office', name: 'Intake docket', description: ['A courier docket records the sealed teapot parcel arriving at Mr Pells’.'] },
    { id: 'repair-seal', placeId: 'polishing-room', name: 'Repair completion seal', description: ['Mr Pells’ seal certifies that the spout collar passed its final test.'] },
    { id: 'maker-sketch', placeId: 'antique-shop', name: 'Maker’s sketch', description: ['The sketch records the genuine teapot’s crescent clasp and small crescent maker mark.'] },
    { id: 'handover-slip', placeId: 'records-hall', name: 'Helper handover slip', description: ['Tobin signs for the sealed, repaired teapot parcel.'] },
    { id: 'storage-tag', placeId: 'flower-stall', name: 'Storage tag', description: ['A green tag directs the repaired teapot parcel to the allotment clean cupboard.'] },
    { id: 'cupboard-key', placeId: 'tool-shed', name: 'Cupboard key', description: ['A green key hangs from the exact hook named by the storage tag.'] },
    { id: 'inspection-stamp', placeId: 'judges-table', name: 'Inspection stamp', description: ['The judges’ stamp approves only the genuine teapot after its marks are checked.'] },
    { id: 'silver-teapot', name: 'Silver Teapot', description: ['The genuine fete teapot, with its sound spout, crescent clasp and fresh repair seal.'] },
  ],
  clues: [
    { id: 'tea-order', placeId: 'tea-room', name: 'Handwritten tea order', text: ['Mabel’s loops and capital M match the signed borrowing card.'] },
    { id: 'organiser-rota', placeId: 'parish-hall', name: 'Organiser rota', text: ['Mrs Finch’s dated rota shows Mabel’s loan was approved and witnessed.'] },
    { id: 'spout-sketch', placeId: 'repair-workshop', name: 'Loose-spout sketch', text: ['The drawing shows the exact loose collar named by Mabel’s repair label.'] },
    { id: 'sale-ledger', placeId: 'auction-room', name: 'Official sale ledger', text: ['The teapot lot was cancelled before the sale, so no buyer ever received it.'] },
    { id: 'workshop-log', placeId: 'repair-counter', name: 'Workshop intake log', text: ['The docket and log identify the same sealed teapot parcel entering Mr Pells’ bench.'] },
    { id: 'bench-notes', placeId: 'inspection-bench', name: 'Repair bench notes', text: ['The notes record a stable collar and a successful water test before sealing.'] },
    { id: 'archive-features', placeId: 'silver-archive', name: 'Genuine feature sheet', text: ['The archive confirms that the crescent clasp and maker mark belong to the fete teapot.'] },
    { id: 'trolley-board', placeId: 'delivery-yard', name: 'Helper trolley board', text: ['The board traces Tobin’s signed parcel from the workshop to the allotments.'] },
    { id: 'plot-book', placeId: 'allotment', name: 'Allotment plot book', text: ['The plot book says Tobin stored the repaired silver parcel in the clean cupboard at 2:30.'] },
    { id: 'cupboard-card', placeId: 'clean-cupboard', name: 'Repaired-silver card', text: ['The card lists the teapot by its crescent clasp and directs it to final judging.'] },
    { id: 'reference-card', placeId: 'judging-tent', name: 'Judges’ reference card', text: ['The recovered teapot matches the genuine clasp, maker mark and repair seal.'] },
  ],
  puzzles: [
    {
      id: 'prove-borrower', placeId: 'tea-room', family: 'compare-clues',
      prompt: ['Compare the signed borrowing card with Mabel’s tea order.'],
      completion: ['The handwriting matches. Mabel signed for the Silver Teapot.'],
    },
    {
      id: 'prove-consent', placeId: 'parish-hall', family: 'compare-clues',
      prompt: ['Match the witness note to the organiser’s rota.'],
      completion: ['Mrs Finch approved the loan, with Mrs Dallow present. Mabel did not take it in secret.'],
    },
    {
      id: 'prove-repair-need', placeId: 'repair-workshop', family: 'compare-clues',
      prompt: ['Match the repair label to the loose-spout sketch.'],
      completion: ['The loose collar explains the repair trip: the teapot was unsafe to fill, not being stolen.'],
    },
    {
      id: 'disprove-sale', placeId: 'auction-room', family: 'compare-clues',
      prompt: ['Check the auction rumour slip against the official ledger.'],
      completion: ['The teapot lot was cancelled before sale. The auction story stops being mysterious and becomes untidy.'],
    },
    {
      id: 'confirm-intake', placeId: 'repair-counter', family: 'compare-clues',
      prompt: ['Match the courier intake docket to the workshop log.'],
      completion: ['The same sealed teapot parcel entered Mr Pells’ workshop and went to his repair bench.'],
    },
    {
      id: 'confirm-repair', placeId: 'inspection-bench', family: 'compare-clues',
      prompt: ['Use the completion seal to check the repair bench notes.'],
      completion: ['The collar passed its stability and water tests. The repair was complete, not abandoned.'],
    },
    {
      id: 'identify-genuine-teapot', placeId: 'silver-archive', family: 'compare-clues',
      prompt: ['Compare the maker’s sketch with the genuine feature sheet.'],
      completion: ['The crescent clasp and maker mark are the two identifying features the recovered object must show.'],
    },
    {
      id: 'trace-handover', placeId: 'delivery-yard', family: 'compare-clues',
      prompt: ['Use the helper handover slip to follow the trolley board.'],
      completion: ['Tobin collected the sealed parcel from the workshop and took it towards the allotments.'],
    },
    {
      id: 'trace-storage', placeId: 'allotment', family: 'compare-clues',
      prompt: ['Match the green storage tag to the plot book.'],
      completion: ['The tag and plot book agree: Tobin stored the teapot in the clean cupboard at 2:30.'],
    },
    {
      id: 'recover-teapot', placeId: 'clean-cupboard', family: 'use-item',
      prompt: ['Open the clean cupboard with its labelled key.'],
      completion: ['The cupboard opens. The repaired Silver Teapot rests inside without a buyer, substitute or dramatic alibi.'],
    },
    {
      id: 'verify-teapot', placeId: 'judging-tent', family: 'compare-clues',
      prompt: ['Use the inspection stamp after checking every genuine feature.'],
      completion: ['The clasp, maker mark and repair seal all match. The recovered object is the genuine, safe Silver Teapot.'],
    },
    {
      id: 'return-teapot', placeId: 'fete-tent', family: 'use-item',
      prompt: ['Return the verified Silver Teapot to its velvet stand.'],
      completion: ['You return the teapot to its stand. The band starts, the rumours stop, and nobody says “mystery” above indoor volume.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'silver-teapot-long', name: 'The Silver Teapot’s Three Rumours',
      introduction: ['The Silver Teapot has vanished before the village fete. Mabel may be a borrower or a thief, the teapot may have been sold, and a replacement may be hiding in its place. Mrs Finch asks you to test all three explanations, follow the repair and return only the genuine object before judging.'],
      lengths: {
        short: { placeIds: [], requiredStepIds: [] },
        medium: { placeIds: [], requiredStepIds: [] },
        long: {
          placeIds: [
            'village-green', 'library', 'tea-room', 'bakery', 'parish-hall',
            'post-office', 'repair-workshop', 'market-stall', 'auction-room',
            'courier-office', 'repair-counter', 'polishing-room',
            'inspection-bench', 'antique-shop', 'silver-archive', 'records-hall',
            'delivery-yard', 'flower-stall', 'allotment', 'tool-shed',
            'clean-cupboard', 'judges-table', 'judging-tent', 'fete-tent',
          ],
          requiredStepIds: [
            'prove-borrower', 'prove-consent', 'prove-repair-need', 'disprove-sale',
            'confirm-intake', 'confirm-repair', 'identify-genuine-teapot',
            'trace-handover', 'trace-storage', 'recover-teapot',
            'verify-teapot', 'return-teapot',
          ],
        },
      },
      dependencies: {
        'prove-borrower': [],
        'prove-consent': ['prove-borrower'],
        'prove-repair-need': ['prove-consent'],
        'disprove-sale': ['prove-repair-need'],
        'confirm-intake': ['disprove-sale'],
        'confirm-repair': ['confirm-intake'],
        'identify-genuine-teapot': ['confirm-repair'],
        'trace-handover': ['identify-genuine-teapot'],
        'trace-storage': ['trace-handover'],
        'recover-teapot': ['trace-storage'],
        'verify-teapot': ['recover-teapot'],
        'return-teapot': ['verify-teapot'],
      },
      endingIds: ['teapot-returned-long'],
    },
  ],
  endings: [
    {
      id: 'teapot-returned-long',
      conditions: {},
      text: ['Mabel signed for the teapot and had Mrs Finch’s permission. The auction lot was cancelled, and the loose-spout parcel reached Mr Pells, passed its repair tests and left with Tobin for the clean cupboard. You used the archive features to reject any replacement story, recovered and checked the genuine teapot, then returned it to the fete. The judges applaud the evidence, Mabel gets the largest scone, and the village downgrades three rumours to tea-room entertainment.'],
    },
  ],
  solution: {
    steps: [
      { id: 'prove-borrower', placeId: 'tea-room', conditions: { itemsHeld: ['signed-card'], cluesRevealed: ['tea-order'] }, effects: [{ kind: 'unlock-exit', exitId: 'tea-bakery' }] },
      { id: 'prove-consent', placeId: 'parish-hall', conditions: { itemsHeld: ['witness-note'], cluesRevealed: ['organiser-rota'], stepsDone: ['prove-borrower'] }, effects: [{ kind: 'unlock-exit', exitId: 'hall-post' }] },
      { id: 'prove-repair-need', placeId: 'repair-workshop', conditions: { itemsHeld: ['repair-label'], cluesRevealed: ['spout-sketch'], stepsDone: ['prove-consent'] }, effects: [{ kind: 'unlock-exit', exitId: 'workshop-market' }] },
      { id: 'disprove-sale', placeId: 'auction-room', conditions: { itemsHeld: ['auction-slip'], cluesRevealed: ['sale-ledger'], stepsDone: ['prove-repair-need'] }, effects: [{ kind: 'unlock-exit', exitId: 'auction-courier' }] },
      { id: 'confirm-intake', placeId: 'repair-counter', conditions: { itemsHeld: ['intake-docket'], cluesRevealed: ['workshop-log'], stepsDone: ['disprove-sale'] }, effects: [{ kind: 'unlock-exit', exitId: 'counter-polishing' }] },
      { id: 'confirm-repair', placeId: 'inspection-bench', conditions: { itemsHeld: ['repair-seal'], cluesRevealed: ['bench-notes'], stepsDone: ['confirm-intake'] }, effects: [{ kind: 'unlock-exit', exitId: 'inspection-antique' }] },
      { id: 'identify-genuine-teapot', placeId: 'silver-archive', conditions: { itemsHeld: ['maker-sketch'], cluesRevealed: ['archive-features'], stepsDone: ['confirm-repair'] }, effects: [{ kind: 'unlock-exit', exitId: 'archive-records' }] },
      { id: 'trace-handover', placeId: 'delivery-yard', conditions: { itemsHeld: ['handover-slip'], cluesRevealed: ['trolley-board'], stepsDone: ['identify-genuine-teapot'] }, effects: [{ kind: 'unlock-exit', exitId: 'yard-flowers' }] },
      { id: 'trace-storage', placeId: 'allotment', conditions: { itemsHeld: ['storage-tag'], cluesRevealed: ['plot-book'], stepsDone: ['trace-handover'] }, effects: [{ kind: 'unlock-exit', exitId: 'allotment-tools' }] },
      { id: 'recover-teapot', placeId: 'clean-cupboard', conditions: { itemsHeld: ['cupboard-key'], cluesRevealed: ['cupboard-card'], stepsDone: ['trace-storage'] }, effects: [{ kind: 'give-item', itemId: 'silver-teapot' }, { kind: 'unlock-exit', exitId: 'cupboard-judges' }] },
      { id: 'verify-teapot', placeId: 'judging-tent', conditions: { itemsHeld: ['silver-teapot', 'inspection-stamp'], cluesRevealed: ['reference-card'], stepsDone: ['recover-teapot'] }, effects: [{ kind: 'unlock-exit', exitId: 'judging-fete' }] },
      { id: 'return-teapot', placeId: 'fete-tent', conditions: { itemsHeld: ['silver-teapot'], stepsDone: ['verify-teapot'] }, effects: [] },
    ],
    goal: {
      placeId: 'fete-tent',
      conditions: {
        stepsDone: [
          'prove-borrower', 'prove-consent', 'prove-repair-need', 'disprove-sale',
          'confirm-intake', 'confirm-repair', 'identify-genuine-teapot',
          'trace-handover', 'trace-storage', 'recover-teapot',
          'verify-teapot', 'return-teapot',
        ],
      },
    },
  },
} as const satisfies ContentPack;

const silverTeapotLongWorld: AdventureWorld = {
  startPlaceId: silverTeapotLongPack.startPlaceId,
  places: silverTeapotLongPack.places.map(({ id }) => ({ id })),
  exits: silverTeapotLongPack.exits,
  items: silverTeapotLongPack.items.map(({ id, ...item }) =>
    'placeId' in item ? { id, placeId: item.placeId } : { id }),
  clues: silverTeapotLongPack.clues.map(({ id, ...clue }) =>
    'placeId' in clue ? { id, placeId: clue.placeId } : { id }),
  solution: silverTeapotLongPack.solution,
};

const silverTeapotLong: FixedAdventure = {
  id: 'silver-teapot-long',
  shareWord: 'silverteapotlong',
  settings: silverTeapotLongSettings,
  pack: silverTeapotLongPack,
  world: silverTeapotLongWorld,
  plot: silverTeapotLongPack.plots[0],
  proof: {
    facts: [
      { id: 'mabel-borrowed', claim: 'Mabel borrowed the Silver Teapot and signed for it.', sourceStepId: 'prove-borrower' },
      { id: 'loan-approved', claim: 'Mrs Finch approved Mabel’s loan with a witness present.', sourceStepId: 'prove-consent' },
      { id: 'repair-needed', claim: 'Mabel borrowed the teapot because its spout collar was loose.', sourceStepId: 'prove-repair-need' },
      { id: 'sale-rumour-false', claim: 'The teapot was not sold because its auction lot was cancelled.', sourceStepId: 'disprove-sale' },
      { id: 'workshop-intake', claim: 'The sealed teapot parcel entered Mr Pells’ repair bench.', sourceStepId: 'confirm-intake' },
      { id: 'repair-completed', claim: 'The spout collar passed its final tests and was sealed.', sourceStepId: 'confirm-repair' },
      { id: 'genuine-features-known', claim: 'The archive establishes the features of the genuine fete teapot.', sourceStepId: 'identify-genuine-teapot' },
      { id: 'helper-handover', claim: 'Tobin collected the repaired teapot and took it to the allotments.', sourceStepId: 'trace-handover' },
      { id: 'cupboard-storage', claim: 'Tobin stored the teapot in the allotment clean cupboard.', sourceStepId: 'trace-storage' },
      { id: 'teapot-recovered', claim: 'The player recovered the repaired Silver Teapot.', sourceStepId: 'recover-teapot' },
      { id: 'teapot-verified', claim: 'The recovered object matches every feature of the genuine teapot.', sourceStepId: 'verify-teapot' },
      { id: 'teapot-returned', claim: 'The player returned the genuine teapot to the fete stand.', sourceStepId: 'return-teapot' },
    ],
    storyPurpose: {
      text: 'Test the theft, sale and replacement stories, then prove the genuine repaired teapot’s route and return it.',
      factIds: [
        'mabel-borrowed', 'loan-approved', 'repair-needed', 'sale-rumour-false',
        'workshop-intake', 'repair-completed', 'genuine-features-known',
        'helper-handover', 'cupboard-storage', 'teapot-recovered',
        'teapot-verified', 'teapot-returned',
      ],
    },
    objective: {
      text: 'Prove the loan, test the rumours, follow the repair and handover, identify the genuine teapot and return it.',
      factIds: [
        'mabel-borrowed', 'loan-approved', 'repair-needed', 'sale-rumour-false',
        'workshop-intake', 'repair-completed', 'genuine-features-known',
        'helper-handover', 'cupboard-storage', 'teapot-recovered',
        'teapot-verified', 'teapot-returned',
      ],
    },
    ending: linkEndingProof(
      'teapot-returned-long',
      'Mabel signed for the teapot and had Mrs Finch’s permission. The auction lot was cancelled, and the loose-spout parcel reached Mr Pells, passed its repair tests and left with Tobin for the clean cupboard. You used the archive features to reject any replacement story, recovered and checked the genuine teapot, then returned it to the fete. The judges applaud the evidence, Mabel gets the largest scone, and the village downgrades three rumours to tea-room entertainment.',
      [
        'mabel-borrowed', 'loan-approved', 'repair-needed', 'sale-rumour-false',
        'workshop-intake', 'repair-completed', 'genuine-features-known',
        'helper-handover', 'cupboard-storage', 'teapot-recovered',
        'teapot-verified', 'teapot-returned',
      ],
    ),
  },
};

const catalogue: readonly FixedAdventure[] = [
  silverTeapot,
  silverTeapotMedium,
  silverTeapotLong,
  ...createDisruptedEventAdventures(),
  ...falseAccusationAdventures,
  ...hiddenMotiveAdventures,
  ...alteredRecordAdventures,
];
const validatedCatalogueEntries = new WeakSet<FixedAdventure>();

/**
 * Lists fixed Adventures available for one genre and length.
 *
 * @param genre - The player-selected genre.
 * @param length - The player-selected length.
 * @param excludedCatalogueId - A catalogue entry to leave out when another is available.
 * @returns Detached settings for every matching catalogue entry.
 */
export function fixedSettingsMatching(
  genre: AdventureGenre,
  length: AdventureLength,
  excludedCatalogueId?: string,
): readonly AdventureSettings[] {
  return catalogue
    .filter(({ settings }) =>
      settings.genre === genre
      && settings.length === length
      && settings.catalogueId !== excludedCatalogueId)
    .map(({ settings }) => ({ ...settings }));
}

/**
 * Selects a fixed Adventure for a genre and length, if one is released.
 *
 * @param genre - The player-selected genre.
 * @param length - The player-selected length.
 * @param choiceOrExcluded - A pool index or catalogue ID to leave out.
 * @returns Settings for the matching catalogue entry, or undefined.
 * @throws RangeError if the numeric choice is not a non-negative whole number.
 */
export function fixedSettingsFor(
  genre: AdventureGenre,
  length: AdventureLength,
  choiceOrExcluded: number | string = 0,
): AdventureSettings | undefined {
  if (typeof choiceOrExcluded === 'string') {
    const [entry] = fixedSettingsMatching(genre, length, choiceOrExcluded);
    return entry ? { ...entry } : undefined;
  }
  if (!Number.isInteger(choiceOrExcluded) || choiceOrExcluded < 0) {
    throw new RangeError(
      'Choose a non-negative whole number for a fixed Adventure.',
    );
  }
  const entries = fixedSettingsMatching(genre, length);
  const entry = entries[choiceOrExcluded % entries.length];
  return entry ? { ...entry } : undefined;
}

/**
 * Resolves fixed settings to a complete catalogue entry.
 *
 * @param settings - Starting settings that carry a catalogue ID.
 * @returns A detached complete Adventure.
 * @throws RangeError if the catalogue ID or selected content is invalid.
 */
export function selectFixedAdventure(settings: AdventureSettings): FixedAdventure {
  const entry = catalogue.find(({ id }) => id === settings.catalogueId);
  if (!entry || entry.settings.genre !== settings.genre || entry.settings.length !== settings.length) {
    throw new RangeError('That fixed Adventure is not in the catalogue.');
  }
  // Pinned catalogue entries are immutable, so repeated selections need not
  // rerun the route search. Explicit validation of caller data stays strict.
  if (!validatedCatalogueEntries.has(entry)) {
    validateFixedAdventure(entry);
    validatedCatalogueEntries.add(entry);
  }
  return structuredClone(entry);
}

/**
 * Finds the fixed catalogue entry represented by a new-format share word.
 *
 * @param input - A player-entered share word.
 * @returns Fixed Adventure settings, or undefined when the word is not fixed.
 */
export function fixedSettingsFromShareWord(input: string): AdventureSettings | undefined {
  const normalised = input.toLowerCase().replace(/[\s-]+/g, '');
  const entry = catalogue.find(({ shareWord }) => shareWord === normalised);
  return entry ? { ...entry.settings } : undefined;
}

/**
 * Checks the complete causal proof for one fixed catalogue entry.
 *
 * @param adventure - The complete world, story and machine-readable proof.
 * @throws RangeError if a Story claim can be reached without its required facts.
 */
export function validateFixedAdventure(adventure: FixedAdventure): void {
  validateWorld(adventure.world);
  if (adventure.pack.plots.find(({ id }) => id === adventure.plot.id) !== adventure.plot
    && JSON.stringify(adventure.pack.plots[0]) !== JSON.stringify(adventure.plot)) {
    throw new RangeError('The fixed plot does not belong to its content pack.');
  }
  const result = checkWinnability(adventure.world);
  if ('tooLarge' in result || !result.winnable) {
    throw new RangeError('The fixed Adventure is not winnable.');
  }

  const facts = new Map(adventure.proof.facts.map((fact) => [fact.id, fact]));
  if (facts.size !== adventure.proof.facts.length) {
    throw new RangeError('The Adventure proof has a repeated Story fact ID.');
  }
  const goalSteps = requiredGoalSteps(adventure.world);
  for (const fact of adventure.proof.facts) {
    const sourceStep = adventure.world.solution.steps.find(({ id }) => id === fact.sourceStepId);
    if (!sourceStep) {
      throw new RangeError(`The Story fact "${fact.id}" has no source step.`);
    }
    const explicitAction = (sourceStep.conditions.itemsHeld?.length ?? 0) > 0
      || sourceStep.choiceId !== undefined
      || sourceStep.effects.some(({ kind }) => kind === 'end-adventure');
    if (!explicitAction) {
      throw new RangeError(
        `The Story fact "${fact.id}" is not proved by an explicit player action.`,
      );
    }
    if (!goalSteps.has(fact.sourceStepId)) {
      throw new RangeError(`A winning route need not prove the Story fact "${fact.id}".`);
    }
    for (const entityRef of fact.entityRefs ?? []) {
      validateReachableEntity(adventure, entityRef);
    }
    for (const entityRef of entityReferencesNamedIn(adventure, fact.claim)) {
      validateReachableEntity(adventure, entityRef);
    }
  }
  for (const [label, claim] of [
    ['Story purpose', adventure.proof.storyPurpose],
    ['Objective', adventure.proof.objective],
  ] as const) {
    if (!claim.text.trim()) {
      throw new RangeError('The Adventure proof contains an empty Story claim.');
    }
    for (const factId of claim.factIds) {
      if (!facts.has(factId)) {
        throw new RangeError(`A Story claim refers to the unknown fact "${factId}".`);
      }
    }
    for (const fact of adventure.proof.facts) {
      if (!claim.factIds.includes(fact.id)) {
        throw new RangeError(`The ${label} must require the Story fact "${fact.id}".`);
      }
    }
  }

  if (adventure.plot.endingIds.length !== 1
    || adventure.proof.ending.endingId !== adventure.plot.endingIds[0]) {
    throw new RangeError('The Ending proof must link the selected plot Ending.');
  }
  const ending = adventure.pack.endings.find(
    ({ id }) => id === adventure.proof.ending.endingId,
  );
  if (!ending) {
    throw new RangeError('The Ending proof refers to unknown authored text.');
  }
  const endingLinkedFactIds = new Set<string>();
  for (let index = 0; index < ending.text.length; index += 1) {
    const part = ending.text[index];
    const proofPart = adventure.proof.ending.parts[index];
    const factIds = proofPart?.factIds ?? [];
    const provedEntities = new Set(factIds.flatMap((factId) => {
      const fact = facts.get(factId);
      if (!fact) {
        throw new RangeError(`A Story claim refers to the unknown fact "${factId}".`);
      }
      endingLinkedFactIds.add(factId);
      return [
        ...(fact.entityRefs ?? []).map(entityReferenceKey),
        ...entityReferencesNamedIn(adventure, fact.claim).map(entityReferenceKey),
      ];
    }));
    const namedEntities = typeof part === 'string'
      ? entityReferencesNamedIn(adventure, part)
      : [part];
    for (const reference of namedEntities) {
      if (!provedEntities.has(entityReferenceKey(reference))) {
        throw new RangeError(
          `The Ending names the ${reference.kind} "${reference.id}" without a supporting Story fact.`,
        );
      }
    }
    if (proofPart && !factIds.length) {
      throw new RangeError('Every displayed Ending part must link to a Story fact.');
    }
    if (proofPart && !sameProsePart(proofPart.prose, part)) {
      throw new RangeError('The displayed Ending is not backed by a linked proof claim.');
    }
  }
  if (adventure.proof.ending.parts.length !== ending.text.length) {
    throw new RangeError('The displayed Ending is not backed by a linked proof claim.');
  }
  for (const fact of adventure.proof.facts) {
    if (!endingLinkedFactIds.has(fact.id)) {
      throw new RangeError(`The Ending must require the Story fact "${fact.id}".`);
    }
  }
}

/** Compares literal prose and entity references without relying on object identity. */
function sameProsePart(left: string | EntityReference, right: string | EntityReference): boolean {
  return typeof left === 'string' || typeof right === 'string'
    ? left === right
    : left.kind === right.kind && left.id === right.id;
}

function requiredGoalSteps(world: AdventureWorld): ReadonlySet<string> {
  const required = new Set(world.solution.goal.conditions.stepsDone ?? []);
  const byId = new Map(world.solution.steps.map((step) => [step.id, step]));
  for (const stepId of required) {
    for (const dependency of byId.get(stepId)?.conditions.stepsDone ?? []) {
      required.add(dependency);
    }
  }
  return required;
}

function entityReferenceKey(reference: EntityReference): string {
  return `${reference.kind}:${reference.id}`;
}

function entityReferencesNamedIn(
  adventure: FixedAdventure,
  text: string,
): readonly EntityReference[] {
  const references: EntityReference[] = [];
  const { pack } = adventure;
  const add = (kind: EntityReference['kind'], entries: readonly { id: string; name: string }[]) => {
    for (const entry of entries) {
      if (text.toLocaleLowerCase().includes(entry.name.toLocaleLowerCase())) {
        references.push({ kind, id: entry.id });
      }
    }
  };
  add('place', pack.places);
  add('character', pack.characters);
  add('item', pack.items);
  add('clue', pack.clues);
  return references;
}

function validateReachableEntity(
  adventure: FixedAdventure,
  reference: EntityReference,
): void {
  const { pack, world } = adventure;
  const places = reachablePlaceIds(world);
  const sourceExists = reference.kind === 'place'
    ? pack.places.some(({ id }) => id === reference.id) && places.has(reference.id)
    : reference.kind === 'character'
      ? pack.characters.some(({ id, placeId }) =>
        id === reference.id && places.has(placeId))
      : reference.kind === 'item'
        ? pack.items.some(({ id }) => id === reference.id)
          && (world.items.some(({ id, placeId }) =>
            id === reference.id && (placeId === undefined || places.has(placeId)))
            || world.solution.steps.some((step) =>
              places.has(step.placeId) && step.effects.some((effect) =>
                effect.kind === 'give-item' && effect.itemId === reference.id)))
        : pack.clues.some(({ id }) => id === reference.id)
          && (world.clues.some(({ id, placeId }) =>
            id === reference.id && (placeId === undefined || places.has(placeId)))
            || world.solution.steps.some((step) =>
              places.has(step.placeId) && step.effects.some((effect) =>
                effect.kind === 'reveal-clue' && effect.clueId === reference.id)));
  if (!sourceExists) {
    throw new RangeError(
      `The Story fact names an unreachable ${reference.kind} "${reference.id}".`,
    );
  }
}

function reachablePlaceIds(world: AdventureWorld): ReadonlySet<string> {
  const reachable = new Set([world.startPlaceId]);
  const exitsByPlace = new Map<string, string[]>();
  for (const exit of world.exits) {
    const destinations = exitsByPlace.get(exit.fromPlaceId) ?? [];
    destinations.push(exit.toPlaceId);
    exitsByPlace.set(exit.fromPlaceId, destinations);
  }
  for (const placeId of reachable) {
    for (const destination of exitsByPlace.get(placeId) ?? []) {
      reachable.add(destination);
    }
  }
  return reachable;
}
