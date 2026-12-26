import type { AdventureGenre, AdventureLength, AdventureSettings } from './adventure-settings';
import type { AdventureWorld } from './adventure-world';
import type { ContentPack, EntityReference, PlotStructure } from './content/format';
import { createDisruptedEventAdventures } from './fixed-disrupted-event';
import { falseAccusationAdventures } from './content/false-accusation';
import { hiddenMotiveAdventures } from './content/hidden-motive-adventures';
import { checkWinnability, validateWorld } from './winnability';
import { alteredRecordAdventures } from './content/altered-record';
import { linkEndingProof, type AdventureEndingProof } from './adventure-proof';
import { caseQuestions } from './case-questions';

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
  /** Other explicit routes that establish the same fact. */
  readonly alternateStepIds?: readonly string[];
  /** The spoiler-safe question answered by this fact. */
  readonly question?: string;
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
  /** Choice-backed facts used only to prove conditional presentation variants. */
  readonly consequenceFacts?: readonly AdventureStoryFact[];
  readonly storyPurpose: AdventureClaim;
  readonly objective: AdventureClaim;
  /** Proof for the plot's first Ending. */
  readonly ending: AdventureEndingProof;
  /** Proofs for any later condition-selected Ending variants. */
  readonly endingVariants?: readonly AdventureEndingProof[];
}

/** The complete deterministic content and proof for one authored Adventure. */
export interface AuthoredAdventure {
  readonly id: string;
  readonly pack: ContentPack;
  readonly world: AdventureWorld;
  readonly plot: PlotStructure;
  readonly proof: AdventureProof;
}

/** One complete fixed Adventure from the legacy authored catalogue. */
export interface FixedAdventure extends AuthoredAdventure {
  readonly id: FixedAdventureId;
  readonly shareWord: string;
  readonly settings: AdventureSettings;
}

const silverTeapotSettings: AdventureSettings = {
  length: 'short',
  genre: 'cosy-mystery',
  catalogueId: 'silver-teapot-short',
};

const silverTeapotPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-green',
  places: [
    {
      id: 'village-green',
      name: 'Village green',
      description: ['The festival is ready, but the Silver Teapot stand is empty. Mrs Finch checks the clock beside her list of records.'],
      details: [{
        id: 'prize-stand',
        name: 'Empty prize stand',
        aliases: ['prize stand', 'stand'],
        description: 'The stand is empty. Mrs Finch keeps checking the clock.',
      }],
    },
    {
      id: 'tea-room', name: 'Primrose tea room',
      description: ['Mabel polishes a teaspoon while a handwritten tea order sits beside the till.'],
      descriptionVariants: [
        {
          conditions: { stepsDone: ['give-mabel-a-hearing'] },
          text: ['Mabel sets down her teaspoon and leaves the tea order ready for a direct explanation.'],
        },
        {
          conditions: { stepsDone: ['keep-to-mabel-records'] },
          text: ['Mabel keeps the tea order beside the signed record and waits for the checks to speak first.'],
        },
      ],
    },
    { id: 'library', name: 'Lending library', description: ['The festival borrowing register lies open. A signed borrowing card is filed with today’s entry.'] },
    { id: 'post-office', name: 'Post office', description: ['A repair ticket for a loose spout waits in the collection tray.'] },
    { id: 'antique-shop', name: 'Bramble antique shop', description: ['Mr Pells has left a polish sample beside his repair bench. He looks ready to explain the job.'] },
    { id: 'potting-shed', name: 'Allotment potting shed', description: ['A locked clean cupboard stands under a note asking the festival helpers to keep repaired items inside.'] },
    { id: 'garden-path', name: 'Garden path', description: ['Fresh wheelbarrow tracks lead from the community garden towards the festival.'] },
    { id: 'fete-tent', name: 'Fete tent', description: ['An empty velvet stand waits for the missing prize beside the rosettes.'] },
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
      description: ['Mrs Finch, the festival organiser, has a list of facts to check and very little time.'],
      motive: ['She wants proof before anyone is blamed, and the missing prize back before judging.'],
      conversations: [
        { id: 'stand', label: 'The missing Silver Teapot', aliases: ['teapot', 'stand'], response: ['Go to the Lending library and inspect the borrowing register. Then visit the Primrose tea room and compare the signatures.'] },
        {
          id: 'hearing', label: 'Give the borrower a fair hearing',
          aliases: ['Give Mabel a fair hearing', 'hear Mabel', 'fair hearing'],
          choiceStepId: 'give-mabel-a-hearing',
          response: ['Ask Mabel directly when you reach the tea room. I want the truth, not a shortcut around her.'],
        },
        {
          id: 'records-first', label: 'Keep to the records first', aliases: ['records first', 'check Mabel'],
          choiceStepId: 'keep-to-mabel-records',
          response: ['Check the borrowing card and tea order before relying on anyone’s account.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'give-mabel-a-hearing',
          summary: ['Mrs Finch said Mabel should have a fair hearing before anyone blamed her.'],
        },
        {
          sourceStepId: 'keep-to-mabel-records',
          summary: ['Mrs Finch said the records should be checked before relying on Mabel’s account.'],
        },
      ],
    },
    {
      id: 'mabel', name: 'Mabel', placeId: 'tea-room',
      description: ['Mabel runs the tea room and knows who has written today’s orders.'],
      motive: ['She wants the right records to show what happened to the missing prize.'],
      conversations: [
        {
          id: 'teapot', label: 'The missing Silver Teapot', aliases: ['silver teapot'],
          response: ['Compare the borrowing record with my tea order. Then inspect the repair paperwork before deciding why the missing prize was taken.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['give-mabel-a-hearing'] },
              text: ['Thank you for asking me first. Compare the borrowing card with my order, then check the repair ticket for the loose spout.'],
            },
            {
              conditions: { stepsDone: ['keep-to-mabel-records'] },
              text: ['Compare the borrowing card with my order. The repair ticket will explain why I took the teapot.'],
            },
          ],
        },
        {
          id: 'explain', label: 'Let Mabel explain', aliases: ['Mabel explain', 'explain borrowing'],
          choiceStepId: 'let-mabel-explain',
          response: ['I borrowed it because the loose spout could splash boiling tea. I signed the card and took it to Mr Pells, but I should have told Mrs Finch where it was.'],
        },
        {
          id: 'bare-facts', label: 'Ask Mabel for the bare facts', aliases: ['bare facts', 'facts only'],
          choiceStepId: 'ask-mabel-for-facts',
          response: ['I signed for the Silver Teapot, took it to Mr Pells for the loose spout, and left the repaired prize in the clean cupboard.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'let-mabel-explain',
          summary: ['Mabel said she borrowed the teapot to stop a loose spout from splashing and regretted not telling Mrs Finch.'],
        },
        {
          sourceStepId: 'ask-mabel-for-facts',
          summary: ['Mabel said she signed for the teapot, took it for repair and left it in the clean cupboard.'],
        },
      ],
    },
    {
      id: 'pells', name: 'Mr Pells', placeId: 'antique-shop',
      description: ['Mr Pells is the village repairer. His bench holds a record of the loose spout repair.'],
      motive: ['He wants the repair checked and the missing prize safely returned.'],
      conversations: [
        {
          id: 'repair', label: 'The repair', aliases: ['teapot', 'polish'],
          response: ['Inspect the repair record, then compare it with the polish sample. The records explain the work and where to look next.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['let-mabel-explain'] },
              text: ['Mabel caught a real fault before anyone filled the teapot. The repair record and polish sample prove the work, and the cupboard note shows what happened next.'],
            },
            {
              conditions: { stepsDone: ['ask-mabel-for-facts'] },
              text: ['The repair record and polish sample prove the loose-spout work. The cupboard note records the repaired prize’s storage.'],
            },
          ],
        },
        {
          id: 'thank', label: 'Thank Mabel openly', aliases: ['thank Mabel', 'open thanks'],
          choiceStepId: 'thank-mabel-openly',
          response: ['Tell Mabel her quick repair saved the judging from a broken spout. I want her part named plainly at the stand.'],
        },
        {
          id: 'quiet', label: 'Keep the handover quiet', aliases: ['quiet handover', 'keep quiet'],
          choiceStepId: 'keep-mabel-handover-quiet',
          response: ['Keep the thanks modest and record the handover plainly. Mabel’s job is done once the prize is back in place.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'thank-mabel-openly',
          summary: ['Mr Pells said Mabel should be thanked openly for catching the loose spout.'],
        },
        {
          sourceStepId: 'keep-mabel-handover-quiet',
          summary: ['Mr Pells said the return could be recorded plainly without a public fuss.'],
        },
      ],
    },
  ],
  items: [
    {
      id: 'signed-card', placeId: 'library', name: 'Signed borrowing card',
      description: ['The card records a loan for the missing festival prize in bold handwriting and gives the festival date.'],
      reading: ['Festival borrowing card. Loan: festival prize. Date: festival day. Signature: written in bold handwriting.'],
    },
    { id: 'repair-ticket', placeId: 'post-office', name: 'Repair ticket', description: ['The ticket asks for the loose spout on the missing festival prize to be repaired before judging.'], reading: ['Repair request: mend the loose spout on the festival prize before judging.'] },
    { id: 'cupboard-key', placeId: 'antique-shop', name: 'Potting-shed key', description: ['The green key opens the clean cupboard in the allotment potting shed.'] },
    { id: 'silver-teapot', name: 'Silver Teapot', description: ['The polished festival teapot has a firm spout and a fresh repair mark.'] },
  ],
  clues: [
    { id: 'tea-order', placeId: 'tea-room', name: 'Mabel’s tea order', text: ['Mabel’s handwriting on the tea order matches the signature on the borrowing record.'] },
    { id: 'polish-sample', placeId: 'antique-shop', name: 'Polish sample', text: ['The repaired spout and the repair record show why the missing prize was taken away.'] },
    { id: 'cupboard-note', placeId: 'potting-shed', name: 'Cupboard note', text: ['The cupboard note says the repaired prize was stored here for the festival helpers.'] },
  ],
  puzzles: [
    {
      id: 'prove-borrower', placeId: 'tea-room', family: 'compare-clues',
      prompt: ['Compare the Signed borrowing card with Mabel’s tea order to prove who borrowed the missing prize.'],
      completion: ['Mabel borrowed the Silver Teapot. The signatures match.'],
    },
    {
      id: 'prove-reason', placeId: 'antique-shop', family: 'compare-clues',
      prompt: ['Compare the Repair ticket with the Polish sample to prove why the missing prize was borrowed.'],
      completion: ['Mabel borrowed the Silver Teapot to repair its loose spout before the festival.'],
    },
    {
      id: 'find-teapot', placeId: 'potting-shed', family: 'use-item',
      prompt: ['Find the potting-shed key, then use it to inspect the clean cupboard.'],
      completion: ['The Silver Teapot is in the clean cupboard at the allotment potting shed, repaired and ready to return.'],
    },
    {
      id: 'return-teapot', placeId: 'fete-tent', family: 'use-item',
      prompt: ['Return the Silver Teapot to its stand. To do that, type: use Silver Teapot.'],
      completion: ['You returned the Silver Teapot to its stand before judging started.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'silver-teapot-short', name: 'The Silver Teapot Mystery',
      introduction: ['The Silver Teapot is missing just before the village festival. Find out who borrowed it, why it was taken, where it is now, and return it before judging.'],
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
      endingIds: [
        'teapot-returned',
        'teapot-returned-with-thanks',
        'teapot-returned-quietly',
      ],
    },
  ],
  endings: [
    {
      id: 'teapot-returned',
      conditions: {},
      text: ['Mabel borrowed the Silver Teapot to repair its loose spout. You found it in the clean cupboard and returned it to the festival stand. Mrs Finch can start judging, and Mabel earns a scone for being honest.'],
    },
    {
      id: 'teapot-returned-with-thanks',
      conditions: { stepsDone: ['thank-mabel-openly'] },
      text: [
        'Mabel borrowed the Silver Teapot to repair its loose spout. You found it in the clean cupboard and returned it to the festival stand. Mrs Finch can start judging, and Mabel earns a scone for being honest.',
        ' Mabel is thanked openly for getting the teapot repaired.',
      ],
    },
    {
      id: 'teapot-returned-quietly',
      conditions: { stepsDone: ['keep-mabel-handover-quiet'] },
      text: [
        'Mabel borrowed the Silver Teapot to repair its loose spout. You found it in the clean cupboard and returned it to the festival stand. Mrs Finch can start judging, and Mabel earns a scone for being honest.',
        ' Mabel’s careful repair is recorded without a public fuss.',
      ],
    },
  ],
  solution: {
    steps: [
      { id: 'prove-borrower', placeId: 'tea-room', conditions: { itemsHeld: ['signed-card'], cluesRevealed: ['tea-order'] }, effects: [] },
      { id: 'prove-reason', placeId: 'antique-shop', conditions: { itemsHeld: ['repair-ticket'], cluesRevealed: ['polish-sample'], stepsDone: ['prove-borrower'] }, effects: [] },
      { id: 'find-teapot', placeId: 'potting-shed', conditions: { itemsHeld: ['cupboard-key'], cluesRevealed: ['cupboard-note'], stepsDone: ['prove-reason'] }, effects: [{ kind: 'give-item', itemId: 'silver-teapot' }] },
      { id: 'return-teapot', placeId: 'fete-tent', conditions: { itemsHeld: ['silver-teapot'], stepsDone: ['find-teapot'] }, effects: [] },
      {
        id: 'give-mabel-a-hearing', placeId: 'village-green', conditions: {},
        effects: [], choiceId: 'silver-teapot-approach',
      },
      {
        id: 'keep-to-mabel-records', placeId: 'village-green', conditions: {},
        effects: [], choiceId: 'silver-teapot-approach',
      },
      {
        id: 'let-mabel-explain', placeId: 'tea-room',
        conditions: { choicesMade: ['silver-teapot-approach'] },
        effects: [], choiceId: 'silver-teapot-handling',
      },
      {
        id: 'ask-mabel-for-facts', placeId: 'tea-room',
        conditions: { choicesMade: ['silver-teapot-approach'] },
        effects: [], choiceId: 'silver-teapot-handling',
      },
      {
        id: 'thank-mabel-openly', placeId: 'antique-shop',
        conditions: {
          stepsDone: ['prove-reason'],
          choicesMade: ['silver-teapot-approach', 'silver-teapot-handling'],
        },
        effects: [], choiceId: 'silver-teapot-treatment',
      },
      {
        id: 'keep-mabel-handover-quiet', placeId: 'antique-shop',
        conditions: {
          stepsDone: ['prove-reason'],
          choicesMade: ['silver-teapot-approach', 'silver-teapot-handling'],
        },
        effects: [], choiceId: 'silver-teapot-treatment',
      },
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
  shareWord: 'silverteapot-short',
  settings: silverTeapotSettings,
  pack: silverTeapotPack,
  world: silverTeapotWorld,
  plot: silverTeapotPack.plots[0],
  proof: {
    facts: [
      { id: 'mabel-borrowed', claim: 'Mabel borrowed the Silver Teapot.', sourceStepId: 'prove-borrower' },
      { id: 'spout-repair', claim: 'Mabel borrowed it to repair its loose spout.', sourceStepId: 'prove-reason' },
      { id: 'teapot-found', claim: 'You found the repaired Silver Teapot.', sourceStepId: 'find-teapot' },
      { id: 'teapot-returned', claim: 'You returned the Silver Teapot to the festival, so Mrs Finch opens the judging.', sourceStepId: 'return-teapot' },
    ],
    consequenceFacts: [
      {
        id: 'mabel-thanked',
        claim: 'Mabel is thanked openly for getting the teapot repaired.',
        sourceStepId: 'thank-mabel-openly',
        entityRefs: [{ kind: 'character', id: 'mabel' }, { kind: 'item', id: 'silver-teapot' }],
      },
      {
        id: 'mabel-quiet-return',
        claim: 'Mabel’s careful repair is recorded without a public fuss.',
        sourceStepId: 'keep-mabel-handover-quiet',
        entityRefs: [{ kind: 'character', id: 'mabel' }],
      },
    ],
    storyPurpose: {
      text: 'Find the Silver Teapot’s borrower, prove why it was taken, locate it, and return it.',
      factIds: ['mabel-borrowed', 'spout-repair', 'teapot-found', 'teapot-returned'],
    },
    objective: {
      text: 'Find out who borrowed the Silver Teapot, prove why it was taken, find where it is, and return it before judging.',
      factIds: ['mabel-borrowed', 'spout-repair', 'teapot-found', 'teapot-returned'],
    },
    ending: linkEndingProof(
      'teapot-returned',
      'Mabel borrowed the Silver Teapot to repair its loose spout. You found it in the clean cupboard and returned it to the festival stand. Mrs Finch can start judging, and Mabel earns a scone for being honest.',
      ['mabel-borrowed', 'spout-repair', 'teapot-found', 'teapot-returned'],
    ),
    endingVariants: [
      linkEndingProof('teapot-returned-with-thanks', [
        {
          prose: 'Mabel borrowed the Silver Teapot to repair its loose spout. You found it in the clean cupboard and returned it to the festival stand. Mrs Finch can start judging, and Mabel earns a scone for being honest.',
          factIds: ['mabel-borrowed', 'spout-repair', 'teapot-found', 'teapot-returned'],
        },
        {
          prose: ' Mabel is thanked openly for getting the teapot repaired.',
          factIds: ['mabel-thanked'],
        },
      ]),
      linkEndingProof('teapot-returned-quietly', [
        {
          prose: 'Mabel borrowed the Silver Teapot to repair its loose spout. You found it in the clean cupboard and returned it to the festival stand. Mrs Finch can start judging, and Mabel earns a scone for being honest.',
          factIds: ['mabel-borrowed', 'spout-repair', 'teapot-found', 'teapot-returned'],
        },
        {
          prose: ' Mabel’s careful repair is recorded without a public fuss.',
          factIds: ['mabel-quiet-return'],
        },
      ]),
    ],
  },
};

const silverTeapotMediumSettings: AdventureSettings = {
  length: 'medium',
  genre: 'cosy-mystery',
  catalogueId: 'silver-teapot-medium',
};

const silverTeapotMediumPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-green',
  places: [
    { id: 'village-green', name: 'Village green', description: ['The prize stand is empty. Mrs Finch has written the borrowing and sale stories on separate lines.'] },
    { id: 'library', name: 'Lending library', description: ['The festival borrowing register is open at today’s date, with a signed card ready to inspect.'] },
    {
      id: 'tea-room', name: 'Primrose tea room',
      description: ['Mabel has left a handwritten tea order beside the till. It is ready to compare with the borrowing card.'],
      descriptionVariants: [
        {
          conditions: { stepsDone: ['give-mabel-a-hearing'] },
          text: ['Mabel has cleared a chair beside the tea order, ready to explain the loan once the records are checked.'],
        },
        {
          conditions: { stepsDone: ['keep-to-mabel-records'] },
          text: ['Mabel has set the tea order beside the borrowing-card space and waits for the records to be compared.'],
        },
      ],
    },
    { id: 'market-stall', name: 'Market stall', description: ['An auction rumour slip is pinned between Ada’s flowers. The auction room can test the claim.'] },
    { id: 'auction-room', name: 'Old auction room', description: ['The checked sale ledger lists each lot. A quiet reading can settle the auction story.'] },
    { id: 'post-office', name: 'Post office', description: ['A repair label for the missing prize waits in the collection tray beside a red pencil.'] },
    { id: 'workshop', name: 'Pells’ repair workshop', description: ['A repair mark beside the loose-spout model shows Mr Pells’ work on the bench.'] },
    { id: 'parish-hall', name: 'Parish hall', description: ['The festival handover records show when the repaired parcel left the workshop.'] },
    { id: 'delivery-yard', name: 'Delivery yard', description: ['A helper delivery board maps the route from the workshop towards the allotments.'] },
    { id: 'flower-stall', name: 'Flower stall', description: ['A green-ribbon storage tag sits among the prize rosettes.'] },
    { id: 'allotment', name: 'Village allotment', description: ['Fresh wheel tracks end near the clean cupboard. The plot book records the arrival.'] },
    { id: 'potting-shed', name: 'Allotment potting shed', description: ['A green cupboard key hangs below a label that says “festival cupboard”.'] },
    { id: 'clean-cupboard', name: 'Clean cupboard', description: ['The locked cupboard carries a card about a repaired prize.'] },
    { id: 'display-table', name: 'Display table', description: ['An inspection stamp waits beside the judges’ check list for returned silver.'] },
    { id: 'judging-tent', name: 'Judging tent', description: ['The judges’ reference card shows the maker’s mark of the genuine prize.'] },
    { id: 'fete-tent', name: 'Fete tent', description: ['The empty velvet stand leaves a clear outline for the missing prize.'] },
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
      description: ['Mrs Finch, the festival organiser, has two claims to check and one empty stand to fill.'],
      motive: ['She wants the true borrower, reason and route proved before the judging begins.'],
      conversations: [
        { id: 'rumour', label: 'The sale rumour', aliases: ['auction', 'rumour'], response: ['Check the auction story against the official ledger. A rumour is not proof that the missing prize was sold.'] },
        {
          id: 'hearing', label: 'Give the borrower a fair hearing',
          aliases: ['Give Mabel a fair hearing', 'hear Mabel', 'fair hearing'],
          choiceStepId: 'give-mabel-a-hearing',
          response: ['Ask Mabel for her account after you have compared the signatures. A fair check can include her voice.'],
        },
        {
          id: 'records-first', label: 'Keep to the records first', aliases: ['records first', 'check Mabel'],
          choiceStepId: 'keep-to-mabel-records',
          response: ['Settle the signature and sale questions from the records before you decide what Mabel meant by the loan.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'give-mabel-a-hearing',
          summary: ['Mrs Finch said Mabel’s account should be included in a fair check of the loan.'],
        },
        {
          sourceStepId: 'keep-to-mabel-records',
          summary: ['Mrs Finch said the signature and sale records should be settled before relying on Mabel’s account.'],
        },
      ],
    },
    {
      id: 'mabel', name: 'Mabel', placeId: 'tea-room',
      description: ['Mabel runs the tea room and is ready to compare the writing on the borrowing card.'],
      motive: ['She wants the records to show who borrowed the missing prize and why.'],
      conversations: [
        {
          id: 'borrow', label: 'The borrowing card', aliases: ['teapot', 'card'],
          response: ['Bring the signed borrowing record and compare it with my tea order. Then inspect the repair records for the reason.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['give-mabel-a-hearing'] },
              text: ['Thank you for including me in the check. Match the borrowing card to my tea order, then follow the repair label to the workshop.'],
            },
            {
              conditions: { stepsDone: ['keep-to-mabel-records'] },
              text: ['Match the borrowing card to my tea order, then use the repair label and handover record to keep the route factual.'],
            },
          ],
        },
        {
          id: 'explain', label: 'Let Mabel explain the loan', aliases: ['explain loan', 'Mabel explain'],
          choiceStepId: 'let-mabel-explain',
          response: ['The loose spout collar could split under hot water. I borrowed the teapot for Mr Pells to make safe, and I should have left a clearer note for the festival.'],
        },
        {
          id: 'bare-facts', label: 'Ask Mabel for the bare facts', aliases: ['bare facts', 'facts only'],
          choiceStepId: 'ask-mabel-for-facts',
          response: ['I signed for the Silver Teapot, took it to Mr Pells for the loose collar, and the workshop handed the repaired parcel to the festival helper.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'let-mabel-explain',
          summary: ['Mabel said the loose collar could split under hot water and admitted the festival needed a clearer note.'],
        },
        {
          sourceStepId: 'ask-mabel-for-facts',
          summary: ['Mabel said she signed for the teapot and sent it through the workshop handover.'],
        },
      ],
    },
    {
      id: 'pells', name: 'Mr Pells', placeId: 'workshop',
      description: ['Mr Pells keeps the repair marks and handover records in order on his bench.'],
      motive: ['He wants the repair and the later handover to be proved from the records.'],
      conversations: [
        {
          id: 'repair', label: 'The repair', aliases: ['spout', 'teapot'],
          response: ['Compare the repair record with my mark, then inspect the handover records to see where the parcel went.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['let-mabel-explain'] },
              text: ['Mabel noticed the collar before the judges did. Her concern was sound; the repair mark and handover receipt now carry the proof.'],
            },
            {
              conditions: { stepsDone: ['ask-mabel-for-facts'] },
              text: ['The repair mark proves the collar work, and the handover receipt carries the parcel from this workshop by record.'],
            },
          ],
        },
        {
          id: 'credit', label: 'Credit Mabel’s care', aliases: ['credit Mabel', 'Mabel care'],
          choiceStepId: 'credit-mabel-care',
          response: ['Name Mabel’s care when the teapot returns. She noticed the fault and chose a proper repair.'],
        },
        {
          id: 'formal', label: 'Keep the handover formal', aliases: ['formal handover', 'formal'],
          choiceStepId: 'keep-mabel-handover-formal',
          response: ['Record Mabel’s part through the checked repair and handover. Let the verified papers carry the outcome.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'credit-mabel-care',
          summary: ['Mr Pells said Mabel should be credited for noticing the collar fault and choosing a repair.'],
        },
        {
          sourceStepId: 'keep-mabel-handover-formal',
          summary: ['Mr Pells said Mabel’s part should be recorded through the repair and handover papers.'],
        },
      ],
    },
    {
      id: 'ada', name: 'Ada', placeId: 'market-stall',
      description: ['Ada sells flowers and knows which claims have reached the market without proof.'],
      motive: ['She wants the sale rumour checked against the official record.'],
      conversations: [
        { id: 'auction', label: 'The auction story', aliases: ['sale', 'rumour'], response: ['I heard the missing prize was a secret sale lot. Inspect the auction ledger before you believe it.'] },
      ],
    },
  ],
  items: [
    { id: 'signed-card', placeId: 'library', name: 'Signed borrowing card', description: ['The card records a loan for the missing festival prize in a bold signature and gives the festival date.'], reading: ['Festival borrowing card. Loan: festival prize. Date: festival day. Signature: written in bold handwriting.'] },
    { id: 'auction-slip', placeId: 'market-stall', name: 'Auction rumour slip', description: ['The slip claims the missing festival prize was listed as a secret auction lot.'], reading: ['Rumour: the festival prize was listed as a secret auction lot.'] },
    { id: 'repair-label', placeId: 'post-office', name: 'Repair label', description: ['The label names the loose spout collar on the missing festival prize and the repairer.'], reading: ['Repair label: festival prize, loose spout collar. Repairer: Mr Pells.'] },
    { id: 'handover-receipt', placeId: 'parish-hall', name: 'Handover receipt', description: ['The receipt records the repaired festival prize parcel leaving the workshop.'], reading: ['Handover receipt: repaired festival prize parcel collected from the workshop.'] },
    { id: 'storage-tag', placeId: 'flower-stall', name: 'Storage tag', description: ['The green-ribbon tag directs the repaired festival prize to the allotment clean cupboard.'], reading: ['Storage: take the repaired festival prize to the allotment clean cupboard.'] },
    { id: 'cupboard-key', placeId: 'potting-shed', name: 'Cupboard key', description: ['The small green key opens the allotment clean cupboard.'] },
    { id: 'inspection-stamp', placeId: 'display-table', name: 'Inspection stamp', description: ['The judges use this stamp after the Silver Teapot’s maker’s mark is checked.'] },
    { id: 'silver-teapot', name: 'Silver Teapot', description: ['The genuine festival teapot has a repaired spout and the expected maker’s mark.'] },
  ],
  clues: [
    { id: 'tea-order', placeId: 'tea-room', name: 'Handwritten tea order', text: ['Mabel’s handwriting on the tea order matches the signature on the signed loan record.'] },
    { id: 'sale-ledger', placeId: 'auction-room', name: 'Checked sale ledger', text: ['The missing prize does not appear among the auction lots. The secret-lot entry was crossed out.'] },
    { id: 'repair-mark', placeId: 'workshop', name: 'Repair mark', text: ['The repair mark matches the loose spout collar named on the repair record.'] },
    { id: 'delivery-board', placeId: 'delivery-yard', name: 'Helper delivery board', text: ['The route board records a festival helper taking the repaired parcel to the allotments.'] },
    { id: 'plot-book', placeId: 'allotment', name: 'Allotment plot book', text: ['The plot book records the repaired prize going into the allotment clean cupboard.'] },
    { id: 'cupboard-card', placeId: 'clean-cupboard', name: 'Cupboard card', text: ['The cupboard card identifies one repaired prize and says it must return to judging.'] },
    { id: 'genuine-mark', placeId: 'judging-tent', name: 'Genuine teapot mark', text: ['The recovered prize’s maker’s mark matches the judges’ reference picture.'] },
  ],
  puzzles: [
    {
      id: 'prove-borrower', placeId: 'tea-room', family: 'compare-clues',
      prompt: ['Compare the Signed borrowing card with the Handwritten tea order.'],
      completion: ['Mabel borrowed the Silver Teapot. Her signature and the tea order match.'],
    },
    {
      id: 'disprove-sale', placeId: 'auction-room', family: 'compare-clues',
      prompt: ['Inspect the auction rumour, then compare it with the checked sale ledger.'],
      completion: ['The sale story is disproved: the Silver Teapot never entered the auction.'],
    },
    {
      id: 'prove-repair-need', placeId: 'workshop', family: 'compare-clues',
      prompt: ['Compare the Repair label with Mr Pells’ Repair mark.'],
      completion: ['Mabel borrowed the Silver Teapot to repair its loose spout collar before the festival.'],
    },
    {
      id: 'trace-handover', placeId: 'delivery-yard', family: 'compare-clues',
      prompt: ['Inspect the handover record, then compare it with the helper delivery board.'],
      completion: ['The records show a festival helper collected the repaired Silver Teapot parcel from the workshop.'],
    },
    {
      id: 'trace-storage', placeId: 'allotment', family: 'compare-clues',
      prompt: ['Compare the storage tag with the allotment plot book.'],
      completion: ['The helper stored the repaired Silver Teapot in the allotment clean cupboard.'],
    },
    {
      id: 'recover-teapot', placeId: 'clean-cupboard', family: 'use-item',
      prompt: ['Find the cupboard key, then use it to inspect the clean cupboard.'],
      completion: ['You found the repaired Silver Teapot in the clean cupboard. It is now yours to check and return.'],
    },
    {
      id: 'verify-teapot', placeId: 'judging-tent', family: 'compare-clues',
      prompt: ['Inspect the genuine maker’s mark, then use the inspection stamp.'],
      completion: ['The maker’s mark matches. This is the genuine Silver Teapot, repaired and ready for the judges.'],
    },
    {
      id: 'return-teapot', placeId: 'fete-tent', family: 'use-item',
      prompt: ['Return the Silver Teapot to its stand. To do that, type: use Silver Teapot.'],
      completion: ['You returned the genuine Silver Teapot to its stand. The missing-teapot case is solved.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'silver-teapot-medium', name: 'The Silver Teapot and the Sale Rumour',
      introduction: ['The Silver Teapot is missing, and two stories compete for attention: it went for a repair or it was taken to a secret sale. Mrs Finch asks you to follow both stories, prove who borrowed it and why, find where it is stored, verify it, and return it before judging.'],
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
      endingIds: [
        'teapot-returned-medium',
        'teapot-returned-medium-credit',
        'teapot-returned-medium-formal',
      ],
    },
  ],
  endings: [
    {
      id: 'teapot-returned-medium',
      conditions: {},
      text: ['Mabel borrowed the Silver Teapot because its loose spout collar needed repair. The auction rumour was false, and the handover records led to the repaired teapot in the allotment clean cupboard. You found and verified the genuine Silver Teapot, then returned it to the festival stand. Judging can begin.'],
    },
    {
      id: 'teapot-returned-medium-credit',
      conditions: { stepsDone: ['credit-mabel-care'] },
      text: [
        'Mabel borrowed the Silver Teapot because its loose spout collar needed repair. The auction rumour was false, and the handover records led to the repaired teapot in the allotment clean cupboard. You found and verified the genuine Silver Teapot, then returned it to the festival stand. Judging can begin.',
        ' Mabel is praised for protecting the prize from further damage.',
      ],
    },
    {
      id: 'teapot-returned-medium-formal',
      conditions: { stepsDone: ['keep-mabel-handover-formal'] },
      text: [
        'Mabel borrowed the Silver Teapot because its loose spout collar needed repair. The auction rumour was false, and the handover records led to the repaired teapot in the allotment clean cupboard. You found and verified the genuine Silver Teapot, then returned it to the festival stand. Judging can begin.',
        ' Mabel’s part is recorded formally with the verified handover.',
      ],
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
      {
        id: 'give-mabel-a-hearing', placeId: 'village-green', conditions: {},
        effects: [], choiceId: 'silver-teapot-approach',
      },
      {
        id: 'keep-to-mabel-records', placeId: 'village-green', conditions: {},
        effects: [], choiceId: 'silver-teapot-approach',
      },
      {
        id: 'let-mabel-explain', placeId: 'tea-room',
        conditions: { choicesMade: ['silver-teapot-approach'] },
        effects: [], choiceId: 'silver-teapot-handling',
      },
      {
        id: 'ask-mabel-for-facts', placeId: 'tea-room',
        conditions: { choicesMade: ['silver-teapot-approach'] },
        effects: [], choiceId: 'silver-teapot-handling',
      },
      {
        id: 'credit-mabel-care', placeId: 'workshop',
        conditions: {
          stepsDone: ['prove-repair-need'],
          choicesMade: ['silver-teapot-approach', 'silver-teapot-handling'],
        },
        effects: [], choiceId: 'silver-teapot-treatment',
      },
      {
        id: 'keep-mabel-handover-formal', placeId: 'workshop',
        conditions: {
          stepsDone: ['prove-repair-need'],
          choicesMade: ['silver-teapot-approach', 'silver-teapot-handling'],
        },
        effects: [], choiceId: 'silver-teapot-treatment',
      },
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
  shareWord: 'silverteapot-medium',
  settings: silverTeapotMediumSettings,
  pack: silverTeapotMediumPack,
  world: silverTeapotMediumWorld,
  plot: silverTeapotMediumPack.plots[0],
  proof: {
    facts: [
      { id: 'mabel-borrowed', claim: 'Mabel borrowed the Silver Teapot and signed for it.', sourceStepId: 'prove-borrower' },
      { id: 'sale-rumour-false', claim: 'The Silver Teapot never entered the auction.', sourceStepId: 'disprove-sale' },
      { id: 'repair-needed', claim: 'Mr Pells repaired the loose spout collar for Mabel.', sourceStepId: 'prove-repair-need' },
      { id: 'helper-handover', claim: 'A festival helper collected the repaired teapot from the workshop.', sourceStepId: 'trace-handover' },
      { id: 'cupboard-storage', claim: 'The helper stored the teapot in the allotment clean cupboard.', sourceStepId: 'trace-storage' },
      { id: 'teapot-recovered', claim: 'You recovered the repaired Silver Teapot.', sourceStepId: 'recover-teapot' },
      { id: 'teapot-verified', claim: 'The recovered teapot is the genuine Silver Teapot and is ready for judging.', sourceStepId: 'verify-teapot' },
      { id: 'teapot-returned', claim: 'You returned the teapot to the festival stand.', sourceStepId: 'return-teapot' },
    ],
    consequenceFacts: [
      {
        id: 'mabel-credited',
        claim: 'Mabel is praised for protecting the prize from further damage.',
        sourceStepId: 'credit-mabel-care',
        entityRefs: [{ kind: 'character', id: 'mabel' }],
      },
      {
        id: 'mabel-formally-recorded',
        claim: 'Mabel’s part is recorded formally with the verified handover.',
        sourceStepId: 'keep-mabel-handover-formal',
        entityRefs: [{ kind: 'character', id: 'mabel' }],
      },
    ],
    storyPurpose: {
      text: 'Separate the borrowing and sale stories, prove where the repaired teapot went, and return it.',
      factIds: [
        'mabel-borrowed', 'sale-rumour-false', 'repair-needed', 'helper-handover',
        'cupboard-storage', 'teapot-recovered', 'teapot-verified', 'teapot-returned',
      ],
    },
    objective: {
      text: 'Find out who borrowed the Silver Teapot, prove why, check the sale rumour, find where it is stored, and return it before judging.',
      factIds: [
        'mabel-borrowed', 'sale-rumour-false', 'repair-needed', 'helper-handover',
        'cupboard-storage', 'teapot-recovered', 'teapot-verified', 'teapot-returned',
      ],
    },
    ending: linkEndingProof(
      'teapot-returned-medium',
      'Mabel borrowed the Silver Teapot because its loose spout collar needed repair. The auction rumour was false, and the handover records led to the repaired teapot in the allotment clean cupboard. You found and verified the genuine Silver Teapot, then returned it to the festival stand. Judging can begin.',
      [
        'mabel-borrowed', 'sale-rumour-false', 'repair-needed', 'helper-handover',
        'cupboard-storage', 'teapot-recovered', 'teapot-verified', 'teapot-returned',
      ],
    ),
    endingVariants: [
      linkEndingProof('teapot-returned-medium-credit', [
        {
          prose: 'Mabel borrowed the Silver Teapot because its loose spout collar needed repair. The auction rumour was false, and the handover records led to the repaired teapot in the allotment clean cupboard. You found and verified the genuine Silver Teapot, then returned it to the festival stand. Judging can begin.',
          factIds: [
            'mabel-borrowed', 'sale-rumour-false', 'repair-needed', 'helper-handover',
            'cupboard-storage', 'teapot-recovered', 'teapot-verified', 'teapot-returned',
          ],
        },
        {
          prose: ' Mabel is praised for protecting the prize from further damage.',
          factIds: ['mabel-credited'],
        },
      ]),
      linkEndingProof('teapot-returned-medium-formal', [
        {
          prose: 'Mabel borrowed the Silver Teapot because its loose spout collar needed repair. The auction rumour was false, and the handover records led to the repaired teapot in the allotment clean cupboard. You found and verified the genuine Silver Teapot, then returned it to the festival stand. Judging can begin.',
          factIds: [
            'mabel-borrowed', 'sale-rumour-false', 'repair-needed', 'helper-handover',
            'cupboard-storage', 'teapot-recovered', 'teapot-verified', 'teapot-returned',
          ],
        },
        {
          prose: ' Mabel’s part is recorded formally with the verified handover.',
          factIds: ['mabel-formally-recorded'],
        },
      ]),
    ],
  },
};

const silverTeapotLongSettings: AdventureSettings = {
  length: 'long',
  genre: 'cosy-mystery',
  catalogueId: 'silver-teapot-long',
};

const silverTeapotLongPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-green',
  places: [
    { id: 'village-green', name: 'Village green', description: ['The festival clock ticks above an empty prize stand. Mrs Finch has written three stories down for checking.'] },
    { id: 'library', name: 'Lending library', description: ['The festival borrowing register is open. A signed card records a loan that still needs a signature match.'] },
    {
      id: 'tea-room', name: 'Primrose tea room',
      description: ['Mabel has left a handwritten tea order beside the till for comparison.'],
      descriptionVariants: [
        {
          conditions: { stepsDone: ['give-mabel-a-hearing'] },
          text: ['Mabel has pulled out the tea order and witness details, ready to explain the loan as part of the check.'],
        },
        {
          conditions: { stepsDone: ['keep-to-mabel-records'] },
          text: ['Mabel has lined up the tea order and witness details so the written checks can lead the Conversation.'],
        },
      ],
    },
    { id: 'bakery', name: 'Button bakery', description: ['Mrs Dallow has kept a signed witness note under the flour scale.'] },
    { id: 'parish-hall', name: 'Parish hall', description: ['The organiser’s rota records who approved valuables leaving the festival.'] },
    { id: 'post-office', name: 'Post office', description: ['A repair label marked “urgent before judging” waits in the collection tray.'] },
    { id: 'repair-workshop', name: 'Pells’ repair workshop', description: ['A loose-spout sketch hangs above Mr Pells’ repair bench.'] },
    { id: 'market-stall', name: 'Market stall', description: ['An auction rumour slip sits between Ada’s flowers. The official sale ledger can test its claim.'] },
    { id: 'auction-room', name: 'Old auction room', description: ['The official sale ledger lists every lot and clearly marks one cancellation.'] },
    { id: 'courier-office', name: 'Village courier office', description: ['An intake docket records a sealed parcel, its seal and its arrival time.'] },
    { id: 'repair-counter', name: 'Repair counter', description: ['The workshop log links each intake docket to the workbench that received it.'] },
    { id: 'polishing-room', name: 'Polishing room', description: ['A repair completion seal rests beside the clean polishing cloths.'] },
    { id: 'inspection-bench', name: 'Inspection bench', description: ['The bench notes record the spout collar test and a water test.'] },
    { id: 'antique-shop', name: 'Bramble antique shop', description: ['A maker’s sketch under glass shows the missing prize’s crescent clasp.'] },
    { id: 'silver-archive', name: 'Silver archive', description: ['A genuine feature sheet identifies the clasp and maker’s mark of the festival prize.'] },
    { id: 'records-hall', name: 'Records hall', description: ['A signed handover slip records the repaired parcel leaving the workshop with the festival helper.'] },
    { id: 'delivery-yard', name: 'Delivery yard', description: ['The helper trolley board marks a route from the workshop gate to the allotments.'] },
    { id: 'flower-stall', name: 'Flower stall', description: ['A green storage tag is pinned between the prize ribbons.'] },
    { id: 'allotment', name: 'Village allotment', description: ['The plot book records a silver parcel entering the clean cupboard at half past two.'] },
    { id: 'tool-shed', name: 'Allotment tool shed', description: ['A cupboard key hangs from the hook named on the storage tag.'] },
    { id: 'clean-cupboard', name: 'Clean cupboard', description: ['A repaired-silver card is fixed to the locked cupboard door. The card says the repaired prize is inside.'] },
    { id: 'judges-table', name: 'Judges’ table', description: ['The inspection stamp waits beside the reference card for the genuine prize.'] },
    { id: 'judging-tent', name: 'Judging tent', description: ['A clear cloth marks the final inspection spot for the missing prize.'] },
    { id: 'fete-tent', name: 'Fete tent', description: ['The empty velvet stand leaves a precise outline for the missing prize.'] },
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
      description: ['Mrs Finch, the festival organiser, has separated three claims so each can be checked.'],
      motive: ['She wants the borrower, reason, route and final return proved before judging.'],
      conversations: [
        { id: 'theories', label: 'The three theories', aliases: ['theories', 'rumours'], response: ['Theft, a secret sale, or a replacement. Ask the people involved, compare the records, and follow the evidence instead of guessing.'] },
        {
          id: 'hearing', label: 'Give the borrower a fair hearing',
          aliases: ['Give Mabel a fair hearing', 'hear Mabel', 'fair hearing'],
          choiceStepId: 'give-mabel-a-hearing',
          response: ['Let Mabel explain the loan when the first records agree. A fair check still asks how the fault reached her.'],
        },
        {
          id: 'records-first', label: 'Keep to the records first', aliases: ['records first', 'check Mabel'],
          choiceStepId: 'keep-to-mabel-records',
          response: ['Use the signature, witness and rota before deciding what Mabel’s explanation can add to the case.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'give-mabel-a-hearing',
          summary: ['Mrs Finch said Mabel should explain her part after the first records were checked.'],
        },
        {
          sourceStepId: 'keep-to-mabel-records',
          summary: ['Mrs Finch said the signature, witness and rota should come before Mabel’s account.'],
        },
      ],
    },
    {
      id: 'mabel', name: 'Mabel', placeId: 'tea-room',
      description: ['Mabel runs the tea room and can help compare the handwriting records.'],
      motive: ['She wants the loan and its permission proved from signatures and witnesses.'],
      conversations: [
        {
          id: 'loan', label: 'The loan', aliases: ['teapot', 'borrow'],
          response: ['Compare the signed loan record with my tea order. Then ask Mrs Dallow for the witness record and check the organiser’s rota.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['give-mabel-a-hearing'] },
              text: ['Thank you for hearing the account with the records. Match the signature, then use Mrs Dallow’s witness note and Mrs Finch’s rota before following the repair trail.'],
            },
            {
              conditions: { stepsDone: ['keep-to-mabel-records'] },
              text: ['Start with the signature, witness note and organiser’s rota. They carry the permission separately from my reason for borrowing the teapot.'],
            },
          ],
        },
        {
          id: 'explain', label: 'Let Mabel explain the risk', aliases: ['explain risk', 'Mabel explain'],
          choiceStepId: 'let-mabel-explain',
          response: ['The collar shifted when I lifted the empty teapot. I feared it would fail with boiling tea, so I used the witnessed loan to get Mr Pells to secure it before judging.'],
        },
        {
          id: 'bare-facts', label: 'Ask Mabel for the bare facts', aliases: ['bare facts', 'facts only'],
          choiceStepId: 'ask-mabel-for-facts',
          response: ['Mrs Finch approved the witnessed loan. I sent the teapot for a loose-collar repair, then the workshop trail records the sealed return route.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'let-mabel-explain',
          summary: ['Mabel said the shifting collar could fail with boiling tea, so she used the witnessed loan to arrange a repair.'],
        },
        {
          sourceStepId: 'ask-mabel-for-facts',
          summary: ['Mabel said Mrs Finch approved the witnessed loan and the workshop recorded the repair route.'],
        },
      ],
    },
    {
      id: 'pells', name: 'Mr Pells', placeId: 'repair-workshop',
      description: ['Mr Pells repairs silver and keeps the intake, repair and handover records in order.'],
      motive: ['He wants the complete repair trail checked before anyone claims the missing prize was replaced.'],
      conversations: [
        {
          id: 'repair', label: 'The repair trail', aliases: ['spout', 'repair'],
          response: ['Inspect the repair record and loose-spout sketch. Then compare the intake paperwork, workshop log and repair test records.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['let-mabel-explain'] },
              text: ['Mabel noticed the collar moving before any water test. The sketch, intake trail and test notes show that her concern reached the right bench.'],
            },
            {
              conditions: { stepsDone: ['ask-mabel-for-facts'] },
              text: ['The sketch, intake trail and test notes prove the collar fault and the completed repair without relying on Mabel’s account alone.'],
            },
          ],
        },
      ],
    },
    {
      id: 'ada', name: 'Ada', placeId: 'market-stall',
      description: ['Ada sells flowers and remembers how the auction story reached the market.'],
      motive: ['She wants the sale claim tested against the official ledger.'],
      conversations: [
        { id: 'rumour', label: 'The auction rumour', aliases: ['auction', 'sale'], response: ['People said it was a secret lot. Inspect the official sale ledger before deciding what happened.'] },
      ],
    },
    {
      id: 'tobin', name: 'Tobin', placeId: 'delivery-yard',
      description: ['Tobin, the festival helper, uses a trolley and records each parcel route.'],
      motive: ['He wants the handover and storage route proved from his records.'],
      conversations: [
        {
          id: 'parcel', label: 'The parcel route', aliases: ['trolley', 'teapot'],
          response: ['Compare the handover record with my route board, then follow the storage record to the allotment log.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['let-mabel-explain'] },
              text: ['Mabel’s caution fits the route you are checking. My handover slip and trolley board prove who carried the sealed repair, and the allotment record completes where it went.'],
            },
            {
              conditions: { stepsDone: ['ask-mabel-for-facts'] },
              text: ['The handover slip, trolley board and allotment record prove the route without needing a wider claim about Mabel.'],
            },
          ],
        },
        {
          id: 'include', label: 'Invite Mabel to the return', aliases: ['include Mabel', 'invite Mabel'],
          choiceStepId: 'invite-mabel-to-return',
          response: ['Ask Mabel to stand by the prize when it goes back. The route is proved, and she should hear how the loose collar was made safe.'],
        },
        {
          id: 'formal', label: 'Keep the return formal', aliases: ['formal return', 'formal'],
          choiceStepId: 'keep-mabel-return-formal',
          response: ['Put the sealed route and return in a plain record. Mabel can be treated fairly without turning the handover into a ceremony.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'invite-mabel-to-return',
          summary: ['Tobin said Mabel should be present when the repaired teapot returns.'],
        },
        {
          sourceStepId: 'keep-mabel-return-formal',
          summary: ['Tobin said the route and return should be recorded plainly without a ceremony.'],
        },
      ],
    },
  ],
  items: [
    { id: 'signed-card', placeId: 'library', name: 'Signed borrowing card', description: ['The card records the loan for the missing festival prize and a signature to compare.'], reading: ['Festival borrowing card. Loan: festival prize. The card bears a signature to compare.'] },
    { id: 'witness-note', placeId: 'bakery', name: 'Witness note', description: ['Mrs Dallow’s note records who approved the loan and witnessed it.'], reading: ['Loan approved by Mrs Finch. Witnessed by Mrs Dallow.'] },
    { id: 'repair-label', placeId: 'post-office', name: 'Repair label', description: ['The label names the missing festival prize, its loose spout collar and Mr Pells’ workshop.'], reading: ['Repair label: festival prize, loose spout collar. Destination: Mr Pells’ workshop.'] },
    { id: 'auction-slip', placeId: 'market-stall', name: 'Auction rumour slip', description: ['The handwritten slip claims the missing festival prize was listed as a secret sale lot.'], reading: ['Rumour: the festival prize was listed as a secret sale lot.'] },
    { id: 'intake-docket', placeId: 'courier-office', name: 'Intake docket', description: ['The courier docket records a sealed parcel from the missing festival prize arriving at Mr Pells’ workshop.'], reading: ['Courier intake: sealed festival prize parcel received at Mr Pells’ workshop.'] },
    { id: 'repair-seal', placeId: 'polishing-room', name: 'Repair completion seal', description: ['Mr Pells’ seal records the spout collar passing its final repair test.'], reading: ['Repair complete: spout collar passed its final test. Mr Pells.'] },
    { id: 'maker-sketch', placeId: 'antique-shop', name: 'Maker’s sketch', description: ['The sketch records the genuine festival prize’s crescent clasp and maker’s mark.'], reading: ['Genuine festival prize: crescent clasp and maker’s mark.'] },
    { id: 'handover-slip', placeId: 'records-hall', name: 'Helper handover slip', description: ['Tobin’s slip records him collecting the sealed, repaired festival prize parcel.'], reading: ['Handover: Tobin collected the sealed, repaired festival prize parcel.'] },
    { id: 'storage-tag', placeId: 'flower-stall', name: 'Storage tag', description: ['The green tag directs the repaired festival prize parcel to the allotment clean cupboard.'], reading: ['Storage: take the repaired festival prize parcel to the allotment clean cupboard.'] },
    { id: 'cupboard-key', placeId: 'tool-shed', name: 'Cupboard key', description: ['The green key opens the clean cupboard named by the storage tag.'] },
    { id: 'inspection-stamp', placeId: 'judges-table', name: 'Inspection stamp', description: ['The judges use this stamp after every genuine feature of the Silver Teapot is checked.'] },
    { id: 'silver-teapot', name: 'Silver Teapot', description: ['The genuine festival teapot has a sound spout, crescent clasp and fresh repair seal.'] },
  ],
  clues: [
    { id: 'tea-order', placeId: 'tea-room', name: 'Handwritten tea order', text: ['Mabel’s handwriting on the tea order matches the signature on the loan record.'] },
    { id: 'organiser-rota', placeId: 'parish-hall', name: 'Organiser rota', text: ['Mrs Finch’s rota records the approved loan and names Mrs Dallow as witness.'] },
    { id: 'spout-sketch', placeId: 'repair-workshop', name: 'Loose-spout sketch', text: ['The sketch shows the loose collar named on the repair record for the missing prize.'] },
    { id: 'sale-ledger', placeId: 'auction-room', name: 'Official sale ledger', text: ['The prize lot was cancelled before the sale. No buyer received it.'] },
    { id: 'workshop-log', placeId: 'repair-counter', name: 'Workshop intake log', text: ['The docket and workshop log record the same sealed parcel entering Mr Pells’ bench.'] },
    { id: 'bench-notes', placeId: 'inspection-bench', name: 'Repair bench notes', text: ['The bench notes record a stable spout collar and a successful water test before sealing.'] },
    { id: 'archive-features', placeId: 'silver-archive', name: 'Genuine feature sheet', text: ['The archive confirms that the crescent clasp and maker’s mark identify the genuine prize.'] },
    { id: 'trolley-board', placeId: 'delivery-yard', name: 'Helper trolley board', text: ['The board traces Tobin’s signed parcel from the workshop to the allotments.'] },
    { id: 'plot-book', placeId: 'allotment', name: 'Allotment plot book', text: ['The plot book records Tobin putting the repaired parcel in the clean cupboard at 2:30 pm.'] },
    { id: 'cupboard-card', placeId: 'clean-cupboard', name: 'Repaired-silver card', text: ['The card identifies the repaired prize by its crescent clasp and directs it to final judging.'] },
    { id: 'reference-card', placeId: 'judging-tent', name: 'Judges’ reference card', text: ['The recovered prize matches the genuine clasp, maker’s mark and repair seal.'] },
  ],
  puzzles: [
    {
      id: 'prove-borrower', placeId: 'tea-room', family: 'compare-clues',
      prompt: ['Compare the Signed borrowing card with the Handwritten tea order.'],
      completion: ['Mabel borrowed the Silver Teapot. The signatures match.'],
    },
    {
      id: 'prove-consent', placeId: 'parish-hall', family: 'compare-clues',
      prompt: ['Compare the witness note with the organiser’s rota.'],
      completion: ['Mrs Finch approved Mabel’s loan, and Mrs Dallow witnessed it. The loan was not secret.'],
    },
    {
      id: 'prove-repair-need', placeId: 'repair-workshop', family: 'compare-clues',
      prompt: ['Compare the Repair label with the Loose-spout sketch.'],
      completion: ['Mabel borrowed the Silver Teapot because its loose spout collar made it unsafe to fill.'],
    },
    {
      id: 'disprove-sale', placeId: 'auction-room', family: 'compare-clues',
      prompt: ['Inspect the auction rumour, then compare it with the official sale ledger.'],
      completion: ['The Silver Teapot lot was cancelled before the sale, so the secret-sale story is false.'],
    },
    {
      id: 'confirm-intake', placeId: 'repair-counter', family: 'compare-clues',
      prompt: ['Compare the intake docket with the workshop log.'],
      completion: ['The same sealed Silver Teapot parcel entered Mr Pells’ workshop and reached his repair bench.'],
    },
    {
      id: 'confirm-repair', placeId: 'inspection-bench', family: 'compare-clues',
      prompt: ['Inspect the repair seal and compare it with the bench notes.'],
      completion: ['The collar passed the stability and water tests. The repair was completed and sealed.'],
    },
    {
      id: 'identify-genuine-teapot', placeId: 'silver-archive', family: 'compare-clues',
      prompt: ['Compare the maker’s sketch with the genuine feature sheet.'],
      completion: ['The crescent clasp and maker’s mark identify the genuine Silver Teapot.'],
    },
    {
      id: 'trace-handover', placeId: 'delivery-yard', family: 'compare-clues',
      prompt: ['Inspect the handover record, then compare it with the helper’s route board.'],
      completion: ['Tobin collected the sealed Silver Teapot parcel from the workshop and followed the route to the allotments.'],
    },
    {
      id: 'trace-storage', placeId: 'allotment', family: 'compare-clues',
      prompt: ['Compare the storage tag with the allotment plot book.'],
      completion: ['Tobin stored the repaired Silver Teapot in the allotment clean cupboard at 2:30 pm.'],
    },
    {
      id: 'recover-teapot', placeId: 'clean-cupboard', family: 'use-item',
      prompt: ['Find the cupboard key, then use it to inspect the clean cupboard.'],
      completion: ['You found the repaired Silver Teapot in the clean cupboard at the allotment. Now verify it before returning it.'],
    },
    {
      id: 'verify-teapot', placeId: 'judging-tent', family: 'compare-clues',
      prompt: ['Inspect every genuine feature, then use the inspection stamp.'],
      completion: ['The clasp, maker’s mark and repair seal all match. This is the genuine, repaired Silver Teapot.'],
    },
    {
      id: 'return-teapot', placeId: 'fete-tent', family: 'use-item',
      prompt: ['Return the Silver Teapot to its stand. To do that, type: use Silver Teapot.'],
      completion: ['You returned the genuine Silver Teapot to its stand. All four parts of the case are proved.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'silver-teapot-long', name: 'The Silver Teapot’s Three Rumours',
      introduction: ['The Silver Teapot is missing before the festival. People say it was stolen, sold or replaced. Test the stories, find out who borrowed it and why, trace where it went, verify the teapot and return it before judging.'],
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
      endingIds: [
        'teapot-returned-long',
        'teapot-returned-long-together',
        'teapot-returned-long-formal',
      ],
    },
  ],
  endings: [
    {
      id: 'teapot-returned-long',
      conditions: {},
      text: ['Mabel borrowed the Silver Teapot with Mrs Finch’s permission because its loose spout collar needed repair. The auction lot was cancelled. The repair records and handover trail showed that Tobin stored the repaired teapot in the allotment clean cupboard. You found it, checked every identifying feature, and returned it to the festival stand. The judges can begin, and the three rumours are settled.'],
    },
    {
      id: 'teapot-returned-long-together',
      conditions: { stepsDone: ['invite-mabel-to-return'] },
      text: [
        'Mabel borrowed the Silver Teapot with Mrs Finch’s permission because its loose spout collar needed repair. The auction lot was cancelled. The repair records and handover trail showed that Tobin stored the repaired teapot in the allotment clean cupboard. You found it, checked every identifying feature, and returned it to the festival stand. The judges can begin, and the three rumours are settled.',
        ' Mabel stands beside the teapot when it is returned.',
      ],
    },
    {
      id: 'teapot-returned-long-formal',
      conditions: { stepsDone: ['keep-mabel-return-formal'] },
      text: [
        'Mabel borrowed the Silver Teapot with Mrs Finch’s permission because its loose spout collar needed repair. The auction lot was cancelled. The repair records and handover trail showed that Tobin stored the repaired teapot in the allotment clean cupboard. You found it, checked every identifying feature, and returned it to the festival stand. The judges can begin, and the three rumours are settled.',
        ' Mabel is treated fairly in a plain record of the return.',
      ],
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
      {
        id: 'give-mabel-a-hearing', placeId: 'village-green', conditions: {},
        effects: [], choiceId: 'silver-teapot-approach',
      },
      {
        id: 'keep-to-mabel-records', placeId: 'village-green', conditions: {},
        effects: [], choiceId: 'silver-teapot-approach',
      },
      {
        id: 'let-mabel-explain', placeId: 'tea-room',
        conditions: { choicesMade: ['silver-teapot-approach'] },
        effects: [], choiceId: 'silver-teapot-handling',
      },
      {
        id: 'ask-mabel-for-facts', placeId: 'tea-room',
        conditions: { choicesMade: ['silver-teapot-approach'] },
        effects: [], choiceId: 'silver-teapot-handling',
      },
      {
        id: 'invite-mabel-to-return', placeId: 'delivery-yard',
        conditions: {
          stepsDone: ['trace-handover'],
          choicesMade: ['silver-teapot-approach', 'silver-teapot-handling'],
        },
        effects: [], choiceId: 'silver-teapot-treatment',
      },
      {
        id: 'keep-mabel-return-formal', placeId: 'delivery-yard',
        conditions: {
          stepsDone: ['trace-handover'],
          choicesMade: ['silver-teapot-approach', 'silver-teapot-handling'],
        },
        effects: [], choiceId: 'silver-teapot-treatment',
      },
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
  shareWord: 'silverteapot-long',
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
      { id: 'genuine-features-known', claim: 'The archive establishes the features of the genuine festival teapot.', sourceStepId: 'identify-genuine-teapot' },
      { id: 'helper-handover', claim: 'Tobin collected the repaired teapot and took it to the allotments.', sourceStepId: 'trace-handover' },
      { id: 'cupboard-storage', claim: 'Tobin stored the teapot in the allotment clean cupboard.', sourceStepId: 'trace-storage' },
      { id: 'teapot-recovered', claim: 'You recovered the repaired Silver Teapot.', sourceStepId: 'recover-teapot' },
      { id: 'teapot-verified', claim: 'The recovered Silver Teapot matches every identifying feature.', sourceStepId: 'verify-teapot' },
      { id: 'teapot-returned', claim: 'You returned the genuine teapot to the festival stand.', sourceStepId: 'return-teapot' },
    ],
    consequenceFacts: [
      {
        id: 'mabel-at-return',
        claim: 'Mabel stands beside the teapot when it is returned.',
        sourceStepId: 'invite-mabel-to-return',
        entityRefs: [{ kind: 'character', id: 'mabel' }, { kind: 'item', id: 'silver-teapot' }],
      },
      {
        id: 'mabel-fair-record',
        claim: 'Mabel is treated fairly in a plain record of the return.',
        sourceStepId: 'keep-mabel-return-formal',
        entityRefs: [{ kind: 'character', id: 'mabel' }],
      },
    ],
    storyPurpose: {
      text: 'Test the theft, sale and replacement stories, prove the genuine teapot’s route, and return it.',
      factIds: [
        'mabel-borrowed', 'loan-approved', 'repair-needed', 'sale-rumour-false',
        'workshop-intake', 'repair-completed', 'genuine-features-known',
        'helper-handover', 'cupboard-storage', 'teapot-recovered',
        'teapot-verified', 'teapot-returned',
      ],
    },
    objective: {
      text: 'Find out who borrowed the Silver Teapot, prove why and who gave permission, trace where it went, check it is genuine, and return it.',
      factIds: [
        'mabel-borrowed', 'loan-approved', 'repair-needed', 'sale-rumour-false',
        'workshop-intake', 'repair-completed', 'genuine-features-known',
        'helper-handover', 'cupboard-storage', 'teapot-recovered',
        'teapot-verified', 'teapot-returned',
      ],
    },
    ending: linkEndingProof(
      'teapot-returned-long',
      'Mabel borrowed the Silver Teapot with Mrs Finch’s permission because its loose spout collar needed repair. The auction lot was cancelled. The repair records and handover trail showed that Tobin stored the repaired teapot in the allotment clean cupboard. You found it, checked every identifying feature, and returned it to the festival stand. The judges can begin, and the three rumours are settled.',
      [
        'mabel-borrowed', 'loan-approved', 'repair-needed', 'sale-rumour-false',
        'workshop-intake', 'repair-completed', 'genuine-features-known',
        'helper-handover', 'cupboard-storage', 'teapot-recovered',
        'teapot-verified', 'teapot-returned',
      ],
    ),
    endingVariants: [
      linkEndingProof('teapot-returned-long-together', [
        {
          prose: 'Mabel borrowed the Silver Teapot with Mrs Finch’s permission because its loose spout collar needed repair. The auction lot was cancelled. The repair records and handover trail showed that Tobin stored the repaired teapot in the allotment clean cupboard. You found it, checked every identifying feature, and returned it to the festival stand. The judges can begin, and the three rumours are settled.',
          factIds: [
            'mabel-borrowed', 'loan-approved', 'repair-needed', 'sale-rumour-false',
            'workshop-intake', 'repair-completed', 'genuine-features-known',
            'helper-handover', 'cupboard-storage', 'teapot-recovered',
            'teapot-verified', 'teapot-returned',
          ],
        },
        {
          prose: ' Mabel stands beside the teapot when it is returned.',
          factIds: ['mabel-at-return'],
        },
      ]),
      linkEndingProof('teapot-returned-long-formal', [
        {
          prose: 'Mabel borrowed the Silver Teapot with Mrs Finch’s permission because its loose spout collar needed repair. The auction lot was cancelled. The repair records and handover trail showed that Tobin stored the repaired teapot in the allotment clean cupboard. You found it, checked every identifying feature, and returned it to the festival stand. The judges can begin, and the three rumours are settled.',
          factIds: [
            'mabel-borrowed', 'loan-approved', 'repair-needed', 'sale-rumour-false',
            'workshop-intake', 'repair-completed', 'genuine-features-known',
            'helper-handover', 'cupboard-storage', 'teapot-recovered',
            'teapot-verified', 'teapot-returned',
          ],
        },
        {
          prose: ' Mabel is treated fairly in a plain record of the return.',
          factIds: ['mabel-fair-record'],
        },
      ]),
    ],
  },
};

const authoredCatalogue: readonly FixedAdventure[] = [
  silverTeapot,
  silverTeapotMedium,
  silverTeapotLong,
  ...createDisruptedEventAdventures(),
  ...falseAccusationAdventures,
  ...hiddenMotiveAdventures,
  ...alteredRecordAdventures,
];
const catalogue: readonly FixedAdventure[] = authoredCatalogue.map((adventure) => {
  const family = adventure.id.replace(/-(short|medium|long)$/, '');
  const questions = caseQuestions[family];
  return {
    ...adventure,
    proof: {
      ...adventure.proof,
      facts: adventure.proof.facts.map((fact) => ({
        ...fact,
        question: questions?.[fact.id],
      })),
    },
  };
});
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
  const entry = catalogue.find(({ shareWord }) =>
    shareWord.toLowerCase().replace(/[\s-]+/g, '') === normalised);
  return entry ? { ...entry.settings } : undefined;
}

/**
 * Checks the complete causal proof for one fixed catalogue entry.
 *
 * @param adventure - The complete world, story and machine-readable proof.
 * @throws RangeError if a Story claim can be reached without its required facts.
 */
export function validateFixedAdventure(adventure: FixedAdventure): void {
  validateAuthoredAdventure(adventure);
}

/**
 * Checks the complete causal proof for one private or fixed authored Adventure.
 *
 * @param adventure - The complete world, story and machine-readable proof.
 * @throws RangeError if a Story claim is unreachable or unsupported.
 */
export function validateAuthoredAdventure(adventure: AuthoredAdventure): void {
  validateWorld(adventure.world);
  if (adventure.pack.plots.find(({ id }) => id === adventure.plot.id) !== adventure.plot
    && JSON.stringify(adventure.pack.plots[0]) !== JSON.stringify(adventure.plot)) {
    throw new RangeError('The fixed plot does not belong to its content pack.');
  }
  const result = checkWinnability(adventure.world);
  if ('tooLarge' in result || !result.winnable) {
    throw new RangeError('The fixed Adventure is not winnable.');
  }

  const stepsById = new Map(adventure.world.solution.steps.map((step) => [step.id, step]));
  const conversationChoiceSteps = new Set<string>();
  for (const character of adventure.pack.characters) {
    for (const topic of character.conversations ?? []) {
      if (topic.choiceStepId === undefined) continue;
      const step = stepsById.get(topic.choiceStepId);
      if (!step?.choiceId || step.placeId !== character.placeId) {
        throw new RangeError(
          `The Conversation topic "${topic.id}" does not select a local mutually exclusive step.`,
        );
      }
      conversationChoiceSteps.add(step.id);
    }
    for (const testimony of character.testimony ?? []) {
      if (!conversationChoiceSteps.has(testimony.sourceStepId)) {
        throw new RangeError(
          `The testimony for "${character.id}" does not come from a disclosed Conversation choice.`,
        );
      }
    }
  }

  const facts = new Map(adventure.proof.facts.map((fact) => [fact.id, fact]));
  if (facts.size !== adventure.proof.facts.length) {
    throw new RangeError('The Adventure proof has a repeated Story fact ID.');
  }
  const consequenceFacts = adventure.proof.consequenceFacts ?? [];
  const consequenceFactsById = new Map(consequenceFacts.map((fact) => [fact.id, fact]));
  const proofFacts = new Map([...facts, ...consequenceFacts.map(
    (fact) => [fact.id, fact] as const,
  )]);
  if (proofFacts.size !== adventure.proof.facts.length + consequenceFacts.length) {
    throw new RangeError('The Adventure proof has a repeated Story fact ID.');
  }
  const goalSteps = requiredGoalSteps(adventure.world);
  for (const fact of adventure.proof.facts) {
    if (!fact.question?.trim() || !fact.question.trim().endsWith('?')) {
      throw new RangeError(`The Story fact "${fact.id}" needs an open question.`);
    }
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
    const goalGroup = (adventure.world.solution.goal.conditions.oneOfStepsDone ?? [])
      .find((group) => group.includes(fact.sourceStepId));
    if (!goalGroup && (fact.alternateStepIds?.length ?? 0) > 0) {
      throw new RangeError(
        `The Story fact "${fact.id}" needs one goal group for its proof routes.`,
      );
    }
    for (const stepId of fact.alternateStepIds ?? []) {
      const alternateStep = stepsById.get(stepId);
      if (!alternateStep) {
        throw new RangeError(
          `The Story fact "${fact.id}" has an unknown alternate source step.`,
        );
      }
      const explicitAlternateAction =
        (alternateStep.conditions.itemsHeld?.length ?? 0) > 0
        || alternateStep.choiceId !== undefined
        || alternateStep.effects.some(({ kind }) => kind === 'end-adventure');
      if (!explicitAlternateAction) {
        throw new RangeError(
          `The Story fact "${fact.id}" has an automatic alternate proof route.`,
        );
      }
      if (!goalGroup?.includes(stepId)) {
        throw new RangeError(
          `The Story fact "${fact.id}" alternate route is not interchangeable in the goal.`,
        );
      }
    }
    const proofStepIds = [fact.sourceStepId, ...fact.alternateStepIds ?? []];
    if (!goalGroup
      ? !goalSteps.has(fact.sourceStepId)
      : !proofStepIds.every((stepId) => goalGroup.includes(stepId))) {
      throw new RangeError(`A winning route need not prove the Story fact "${fact.id}".`);
    }
    for (const entityRef of fact.entityRefs ?? []) {
      validateReachableEntity(adventure, entityRef);
    }
    for (const entityRef of entityReferencesNamedIn(adventure, fact.claim)) {
      validateReachableEntity(adventure, entityRef);
    }
  }
  for (const fact of consequenceFacts) {
    const sourceStep = stepsById.get(fact.sourceStepId);
    if (!sourceStep?.choiceId) {
      throw new RangeError(
        `The consequence Story fact "${fact.id}" must come from a choice step.`,
      );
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

  const endingProofs = [adventure.proof.ending, ...(adventure.proof.endingVariants ?? [])];
  if (endingProofs.length !== adventure.plot.endingIds.length
    || endingProofs.some(({ endingId }) => !adventure.plot.endingIds.includes(endingId))
    || new Set(endingProofs.map(({ endingId }) => endingId)).size !== endingProofs.length) {
    throw new RangeError('Every plot Ending needs one distinct linked proof.');
  }
  const linkedConsequenceFactIds = new Set<string>();
  for (const endingProof of endingProofs) {
    const ending = adventure.pack.endings.find(({ id }) => id === endingProof.endingId);
    if (!ending) {
      throw new RangeError('The Ending proof refers to unknown authored text.');
    }
    const endingChoiceStepIds = new Set(
      (ending.conditions.stepsDone ?? []).filter((id) =>
        stepsById.get(id)?.choiceId !== undefined),
    );
    for (const choiceId of ending.conditions.choicesMade ?? []) {
      for (const step of adventure.world.solution.steps) {
        if (step.choiceId === choiceId) endingChoiceStepIds.add(step.id);
      }
    }
    const endingLinkedFactIds = new Set<string>();
    const linkedTreatmentFactIds = new Set<string>();
    for (let index = 0; index < ending.text.length; index += 1) {
      const part = ending.text[index];
      const proofPart = endingProof.parts[index];
      const factIds = proofPart?.factIds ?? [];
      const prose = typeof part === 'string' ? part : '';
      if (proofPart && !factIds.length) {
        throw new RangeError('Every displayed Ending part must link to a Story fact.');
      }
      for (const factId of factIds) {
        const fact = consequenceFactsById.get(factId);
        if (fact && (!endingChoiceStepIds.has(fact.sourceStepId)
          || !prose.toLocaleLowerCase().includes(fact.claim.toLocaleLowerCase()))) {
          throw new RangeError(
            'Ending treatment claims must link a choice consequence Story fact.',
          );
        }
      }
      for (const fact of consequenceFacts) {
        if (endingChoiceStepIds.has(fact.sourceStepId)
          && prose.toLocaleLowerCase().includes(fact.claim.toLocaleLowerCase())) {
          if (!factIds.includes(fact.id)) {
            throw new RangeError(
              'Ending treatment claims must link a choice consequence Story fact.',
            );
          }
          linkedTreatmentFactIds.add(fact.id);
        }
      }
      const provedEntities = new Set(factIds.flatMap((factId) => {
        const fact = proofFacts.get(factId);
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
      if (proofPart && !sameProsePart(proofPart.prose, part)) {
        throw new RangeError('The displayed Ending is not backed by a linked proof claim.');
      }
    }
    if (endingChoiceStepIds.size && !linkedTreatmentFactIds.size) {
      throw new RangeError(
        'Ending treatment claims must link a choice consequence Story fact.',
      );
    }
    for (const factId of linkedTreatmentFactIds) {
      linkedConsequenceFactIds.add(factId);
    }
    if (endingProof.parts.length !== ending.text.length) {
      throw new RangeError('The displayed Ending is not backed by a linked proof claim.');
    }
    for (const fact of adventure.proof.facts) {
      if (!endingLinkedFactIds.has(fact.id)) {
        throw new RangeError(`The Ending must require the Story fact "${fact.id}".`);
      }
    }
  }
  for (const fact of consequenceFacts) {
    if (!linkedConsequenceFactIds.has(fact.id)) {
      throw new RangeError(
        `The consequence Story fact "${fact.id}" is not linked to a displayed Ending.`,
      );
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
  const required = new Set([
    ...(world.solution.goal.conditions.stepsDone ?? []),
    ...(world.solution.goal.conditions.oneOfStepsDone ?? []).flat(),
  ]);
  const byId = new Map(world.solution.steps.map((step) => [step.id, step]));
  for (const stepId of required) {
    const conditions = byId.get(stepId)?.conditions;
    for (const dependency of [
      ...(conditions?.stepsDone ?? []),
      ...(conditions?.oneOfStepsDone ?? []).flat(),
    ]) {
      required.add(dependency);
    }
  }
  return required;
}

function entityReferenceKey(reference: EntityReference): string {
  return `${reference.kind}:${reference.id}`;
}

function entityReferencesNamedIn(
  adventure: AuthoredAdventure,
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
  adventure: AuthoredAdventure,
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
