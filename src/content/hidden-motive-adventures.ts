import type { AdventureSettings } from '../adventure-settings';
import type { AdventureWorld } from '../adventure-world';
import type { FixedAdventure } from '../fixed-adventures';
import type { ContentPack } from './format';
import { linkEndingProof } from '../adventure-proof';

const brambleBellShortPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-hall',
  places: [
    {
      id: 'village-hall',
      name: 'Village hall',
      description: ['The empty handbell stand waits beside the tea schedule. Afternoon tea cannot start without the Bramble Hall handbell.'],
      details: [{
        id: 'handbell-stand',
        name: 'Empty handbell stand',
        aliases: ['handbell stand', 'stand'],
        description: 'The handbell is missing from its stand. Afternoon tea cannot start without it.',
      }],
    },
    {
      id: 'baker-kitchen',
      name: 'Baker kitchen',
      description: ['Ada checks a tray of buns. One is darker than the rest, but the others are ready to serve.'],
      details: [{
        id: 'bun-tray',
        name: 'Tray of buns',
        aliases: ['bun tray', 'tray', 'cake tray'],
        description: 'Ada checks a tray of buns. One is darker than the rest, but the others are ready to serve.',
      }],
    },
    { id: 'treasurer-office', name: 'Treasurer office', description: ['Oswin keeps the accounts beside a stack of roof repair estimates.'] },
    { id: 'print-room', name: 'Print room', description: ['Freshly corrected programmes lie beside Lottie’s printing desk.'] },
    { id: 'committee-room', name: 'Committee room', description: ['The Motive notes and three supporting records sit under a paperweight shaped like a sleeping duck.'] },
    { id: 'loading-yard', name: 'Loading yard', description: ['The Parcel card sits beside handcart tracks that run from the hall to the repair shop.'] },
    { id: 'clock-shop', name: 'Clock shop', description: ['Kit Vale has the Work ticket and Safety report beside a wrapped repair from Bramble Hall.'] },
    {
      id: 'tea-platform',
      name: 'Tea platform',
      description: ['The cups are ready, but the organiser will not start without the handbell.'],
      descriptionVariants: [
        {
          conditions: { stepsDone: ['ask-ada-openly'] },
          text: ['The cups are ready. Ada has kept the suspicion open enough for the evidence to be explained plainly.'],
        },
        {
          conditions: { stepsDone: ['keep-suspicion-quiet'] },
          text: ['The cups are ready. Ada waits for the records to settle the quiet suspicion without a public fuss.'],
        },
      ],
    },
  ],
  exits: [
    { id: 'hall-baker', fromPlaceId: 'village-hall', toPlaceId: 'baker-kitchen', locked: false },
    { id: 'baker-hall', fromPlaceId: 'baker-kitchen', toPlaceId: 'village-hall', locked: false },
    { id: 'hall-treasurer', fromPlaceId: 'village-hall', toPlaceId: 'treasurer-office', locked: false },
    { id: 'treasurer-hall', fromPlaceId: 'treasurer-office', toPlaceId: 'village-hall', locked: false },
    { id: 'hall-print', fromPlaceId: 'village-hall', toPlaceId: 'print-room', locked: false },
    { id: 'print-hall', fromPlaceId: 'print-room', toPlaceId: 'village-hall', locked: false },
    { id: 'hall-committee', fromPlaceId: 'village-hall', toPlaceId: 'committee-room', locked: false },
    { id: 'committee-hall', fromPlaceId: 'committee-room', toPlaceId: 'village-hall', locked: false },
    { id: 'hall-yard', fromPlaceId: 'village-hall', toPlaceId: 'loading-yard', locked: false },
    { id: 'yard-hall', fromPlaceId: 'loading-yard', toPlaceId: 'village-hall', locked: false },
    { id: 'yard-clock', fromPlaceId: 'loading-yard', toPlaceId: 'clock-shop', locked: false },
    { id: 'clock-yard', fromPlaceId: 'clock-shop', toPlaceId: 'loading-yard', locked: false },
    { id: 'hall-platform', fromPlaceId: 'village-hall', toPlaceId: 'tea-platform', locked: false },
    { id: 'platform-hall', fromPlaceId: 'tea-platform', toPlaceId: 'village-hall', locked: false },
  ],
  characters: [
    {
      id: 'ada', name: 'Ada Purl', placeId: 'baker-kitchen',
      description: ['Ada is the baker. She watches the serving times as closely as the ovens.'],
      motive: ['A short delay might give her time to replace one overcooked bun.'],
      conversations: [
        { id: 'delay', label: 'The delay', aliases: ['bell', 'batch'], response: ['A delay might save one bun, but it would spoil thirty others. Go back to the Village hall and check the serving records before deciding what I wanted.'] },
        {
          id: 'ask-openly', label: 'Ask Ada openly', aliases: ['ask Ada', 'share suspicion'],
          choiceStepId: 'ask-ada-openly',
          response: ['Ask the question plainly. I would rather the records answer it than leave anyone whispering.'],
        },
        {
          id: 'keep-quiet', label: 'Keep suspicion quiet', aliases: ['quiet suspicion', 'records first'],
          choiceStepId: 'keep-suspicion-quiet',
          response: ['Keep the suspicion between us while you check the records. I want the missing bell explained, not a rumour started.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'ask-ada-openly',
          summary: ['Ada said the handbell suspicion should be checked openly.'],
        },
        {
          sourceStepId: 'keep-suspicion-quiet',
          summary: ['Ada said the suspicion should stay quiet while the records are checked.'],
        },
      ],
    },
    {
      id: 'oswin', name: 'Oswin Brill', placeId: 'treasurer-office',
      description: ['Oswin manages the hall accounts and keeps returning to the roof repair budget.'],
      motive: ['He suggested selling the old handbell to help pay for roof repairs.'],
      conversations: [
        { id: 'sale', label: 'The sale', aliases: ['bell', 'roof'], response: ['I did suggest selling the handbell, but the committee made its decision. Go to the Village hall and read the signed record.'] },
      ],
    },
    {
      id: 'lottie', name: 'Lottie Scone', placeId: 'print-room',
      description: ['Lottie prints the programmes and checks each page before it goes out.'],
      motive: ['A delayed opening might hide a wrong date on an early batch of programmes.'],
      conversations: [
        { id: 'programme', label: 'The programme', aliases: ['date', 'printing'], response: ['The first plate had the wrong date. I printed and delivered the correction before the morning copies left. Go back to the Village hall and check the records.'] },
      ],
    },
    {
      id: 'kit', name: 'Kit Vale', placeId: 'clock-shop',
      description: ['Kit maintains Bramble Hall and its equipment. He inspected the handbell that morning.'],
      motive: ['He found a problem with the handbell during the morning inspection.'],
      conversations: [
        {
          id: 'repair', label: 'The inspection', aliases: ['handbell', 'bell'],
          response: ['The Work ticket records the cracked grip and the same-day repair. Use it with the Safety report to explain why the handbell moved.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['ask-ada-openly'] },
              text: ['Ada did not hide the question, so I will not hide the answer. The Work ticket records the cracked grip and the same-day repair.'],
            },
            {
              conditions: { stepsDone: ['keep-suspicion-quiet'] },
              text: ['Thank you for keeping the question careful. The Work ticket records the cracked grip and the same-day repair.'],
            },
          ],
        },
        {
          id: 'hear-account', label: 'Hear Kit’s account', aliases: ['hear Kit out', 'Kit account'],
          choiceStepId: 'hear-kit-account',
          response: ['I found the grip splitting during the inspection. I paid for the repair myself and arranged the same-day work before the handbell could hurt someone.'],
        },
        {
          id: 'repair-facts', label: 'Ask for the repair facts', aliases: ['repair facts', 'facts first'],
          choiceStepId: 'ask-kit-for-facts',
          response: ['The inspection found a split grip. The Work ticket and Safety report prove the repair was needed and carried out the same day.'],
        },
        {
          id: 'thank-kit', label: 'Thank Kit for acting safely',
          aliases: ['thank Kit', 'safe action'],
          choiceStepId: 'thank-kit-for-safety',
          response: ['Thank you. I will explain why the handbell left and show the repair records before anyone uses it.'],
        },
        {
          id: 'repair-rule', label: 'Set a formal repair rule',
          aliases: ['formal rule', 'report repairs'],
          choiceStepId: 'set-repair-reporting-rule',
          response: ['A written repair rule would be fair. I will show the ticket and safety record before the handbell comes back.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'hear-kit-account',
          summary: ['Kit said he moved the handbell after the splitting grip was found in the inspection.'],
        },
        {
          sourceStepId: 'ask-kit-for-facts',
          summary: ['Kit said the Work ticket and Safety report proved the same-day repair.'],
        },
        {
          sourceStepId: 'thank-kit-for-safety',
          summary: ['Kit agreed to explain his safe action and show the repair records.'],
        },
        {
          sourceStepId: 'set-repair-reporting-rule',
          summary: ['Kit agreed to record urgent repairs through a clear written rule.'],
        },
      ],
    },
  ],
  items: [
    { id: 'motive-notes', placeId: 'committee-room', name: 'Motive notes', description: ['Three cards collect the claims you need to compare with the records.'], reading: ['Three cards list the possible reasons and questions to check against the records.'] },
    { id: 'parcel-card', placeId: 'loading-yard', name: 'Parcel card', description: ['The card records a short handcart trip from Bramble Hall with the handbell.'], reading: ['Parcel card: handbell carried by handcart on a short trip from Bramble Hall.'] },
    { id: 'work-ticket', placeId: 'clock-shop', name: 'Work ticket', description: ['The repair ticket carries Kit’s initials, a cracked-grip note and a same-day payment.'], reading: ['Work ticket: cracked grip. Same-day payment. Initialled by Kit.'] },
    { id: 'repaired-handbell', name: 'Repaired handbell', description: ['The Bramble Hall handbell is polished and fitted with a solid new wooden grip.'] },
  ],
  clues: [
    { id: 'oven-ledger', placeId: 'committee-room', name: 'Oven ledger', text: ['Thirty buns are due to serve at the planned start time. A delay would push them past their best.'] },
    { id: 'sale-minute', placeId: 'committee-room', name: 'Sale minute', text: ['The signed committee minute rejects Oswin’s sale proposal before the handbell goes missing.'] },
    { id: 'corrected-programme', placeId: 'committee-room', name: 'Corrected programme', text: ['Lottie’s corrected date was printed and delivered before the handbell disappeared.'] },
    { id: 'wheel-tracks', placeId: 'loading-yard', name: 'Wheel tracks', text: ['The handcart tracks lead from the hall store to the clock shop, matching the parcel card.'] },
    { id: 'safety-report', placeId: 'clock-shop', name: 'Safety report', text: ['Kit found the handbell grip splitting beside the hinge and paid for a same-day repair.'] },
  ],
  puzzles: [
    {
      id: 'test-loud-motives', placeId: 'committee-room', family: 'compare-clues',
      prompt: ['Use the Motive notes to compare the three records and check Ada’s delay, Oswin’s sale and Lottie’s printing mistake.'],
      completion: ['The records narrow the case. Ada needed the handbell on time, Oswin had no approval to sell it, and Lottie had already corrected and delivered the programmes.'],
    },
    {
      id: 'trace-bell-route', placeId: 'loading-yard', family: 'use-item',
      prompt: ['Use the Parcel card to compare it with the wheel tracks and find where the handcart went.'],
      completion: ['The parcel left Bramble Hall for the clock shop. The route explains where the handbell went, but not why.'],
    },
    {
      id: 'recover-handbell', placeId: 'clock-shop', family: 'use-item',
      prompt: ['Use the Work ticket to check it against the safety report, explain the repair and recover the handbell.'],
      completion: ['Kit moved the handbell because its wooden grip was splitting. He paid for the repair himself so it would be safe to use.'],
    },
    {
      id: 'ring-handbell', placeId: 'tea-platform', family: 'use-item',
      prompt: ['Use the Repaired handbell when you have enough evidence and have returned to the tea platform.'],
      completion: ['You return the repaired handbell, explain how the records prove it was taken for repair, and ring it to start afternoon tea.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'bramble-bell-short',
      name: 'The Bramble Hall Handbell',
      introduction: ['The Bramble Hall handbell is missing before afternoon tea starts. Find out who moved it and why, check the evidence, bring it back and ring it to start afternoon tea.'],
      lengths: {
        short: {
          placeIds: ['village-hall', 'baker-kitchen', 'treasurer-office', 'print-room', 'committee-room', 'loading-yard', 'clock-shop', 'tea-platform'],
          requiredStepIds: ['test-loud-motives', 'trace-bell-route', 'recover-handbell', 'ring-handbell'],
        },
        medium: { placeIds: [], requiredStepIds: [] },
        long: { placeIds: [], requiredStepIds: [] },
      },
      dependencies: {
        'test-loud-motives': [],
        'trace-bell-route': ['test-loud-motives'],
        'recover-handbell': ['trace-bell-route'],
        'ring-handbell': ['recover-handbell'],
      },
      endingIds: ['bell-sounded', 'bell-sounded-with-thanks', 'bell-sounded-with-rule'],
    },
  ],
  endings: [
    {
      id: 'bell-sounded',
      conditions: {},
      text: ['Ada needed the handbell on time. Oswin had no authority to sell it, and Lottie had already fixed the programmes. The parcel card and safety report show that Kit moved the handbell to repair its splitting grip. He paid for the work himself so it would be safe to use. You brought it back and rang it to start afternoon tea. Kit gets a round of applause and the only bun that is not overcooked.'],
    },
    {
      id: 'bell-sounded-with-thanks',
      conditions: { stepsDone: ['thank-kit-for-safety'] },
      text: [
        'Ada needed the handbell on time. Oswin had no authority to sell it, and Lottie had already fixed the programmes. The parcel card and safety report show that Kit moved the handbell to repair its splitting grip. He paid for the work himself so it would be safe to use. You brought it back and rang it to start afternoon tea. Kit gets a round of applause and the only bun that is not overcooked.',
        ' The committee thanks Kit for acting before the danger and asks him to keep the repair records open.',
      ],
    },
    {
      id: 'bell-sounded-with-rule',
      conditions: { stepsDone: ['set-repair-reporting-rule'] },
      text: [
        'Ada needed the handbell on time. Oswin had no authority to sell it, and Lottie had already fixed the programmes. The parcel card and safety report show that Kit moved the handbell to repair its splitting grip. He paid for the work himself so it would be safe to use. You brought it back and rang it to start afternoon tea. Kit gets a round of applause and the only bun that is not overcooked.',
        ' The committee records a clear repair rule for urgent safety work, while keeping Kit’s careful action on the record.',
      ],
    },
  ],
  solution: {
    steps: [
      {
        id: 'test-loud-motives',
        placeId: 'committee-room',
        conditions: {
          itemsHeld: ['motive-notes'],
          cluesRevealed: ['oven-ledger', 'sale-minute', 'corrected-programme'],
        },
        effects: [],
      },
      {
        id: 'trace-bell-route',
        placeId: 'loading-yard',
        conditions: {
          itemsHeld: ['parcel-card'],
          cluesRevealed: ['wheel-tracks'],
          stepsDone: ['test-loud-motives'],
        },
        effects: [],
      },
      {
        id: 'recover-handbell',
        placeId: 'clock-shop',
        conditions: {
          itemsHeld: ['work-ticket'],
          cluesRevealed: ['safety-report'],
          stepsDone: ['trace-bell-route'],
        },
        effects: [{ kind: 'give-item', itemId: 'repaired-handbell' }],
      },
      {
        id: 'ring-handbell',
        placeId: 'tea-platform',
        conditions: {
          itemsHeld: ['repaired-handbell'],
          stepsDone: ['recover-handbell'],
        },
        effects: [],
      },
      {
        id: 'ask-ada-openly', placeId: 'baker-kitchen',
        conditions: {}, effects: [], choiceId: 'ada-suspicion',
      },
      {
        id: 'keep-suspicion-quiet', placeId: 'baker-kitchen',
        conditions: {}, effects: [], choiceId: 'ada-suspicion',
      },
      {
        id: 'hear-kit-account', placeId: 'clock-shop',
        conditions: {
          stepsDone: ['trace-bell-route'],
          choicesMade: ['ada-suspicion'],
        },
        effects: [], choiceId: 'kit-account',
      },
      {
        id: 'ask-kit-for-facts', placeId: 'clock-shop',
        conditions: {
          stepsDone: ['trace-bell-route'],
          choicesMade: ['ada-suspicion'],
        },
        effects: [], choiceId: 'kit-account',
      },
      {
        id: 'thank-kit-for-safety', placeId: 'clock-shop',
        conditions: { choicesMade: ['ada-suspicion', 'kit-account'] },
        effects: [], choiceId: 'kit-treatment',
      },
      {
        id: 'set-repair-reporting-rule', placeId: 'clock-shop',
        conditions: { choicesMade: ['ada-suspicion', 'kit-account'] },
        effects: [], choiceId: 'kit-treatment',
      },
    ],
    goal: {
      placeId: 'tea-platform',
      conditions: {
        stepsDone: ['test-loud-motives', 'trace-bell-route', 'recover-handbell', 'ring-handbell'],
      },
    },
  },
} as const satisfies ContentPack;

function linkedExits(placeIds: readonly string[], lockedForwardIds: readonly string[] = []) {
  return placeIds.slice(1).flatMap((placeId, index) => [
    {
      id: `${placeIds[index]}-${placeId}`,
      fromPlaceId: placeIds[index],
      toPlaceId: placeId,
      locked: lockedForwardIds.includes(`${placeIds[index]}-${placeId}`),
    },
    {
      id: `${placeId}-${placeIds[index]}`,
      fromPlaceId: placeId,
      toPlaceId: placeIds[index],
      locked: false,
    },
  ]);
}

function forwardExits(placeIds: readonly string[], lockedIds: readonly string[] = []) {
  return placeIds.slice(1).map((placeId, index) => {
    const id = `${placeIds[index]}-${placeId}`;
    return {
      id,
      fromPlaceId: placeIds[index],
      toPlaceId: placeId,
      locked: lockedIds.includes(id),
    };
  });
}

const brambleBellMediumPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-hall',
  places: [
    { id: 'village-hall', name: 'Village hall', description: ['The handbell is gone from the wall beside the tea schedule. Afternoon service cannot begin.'] },
    { id: 'baker-kitchen', name: 'Baker kitchen', description: ['Ada checks a line of buns and circles the trays that need more time.'] },
    { id: 'pantry-landing', name: 'Pantry landing', description: ['The pantry clock ticks above trays marked with cooking and serving times.'] },
    { id: 'treasurer-office', name: 'Treasurer office', description: ['Oswin has pinned roof estimates above a neatly arranged set of accounts.'] },
    { id: 'roof-ledger-room', name: 'Roof ledger room', description: ['The narrow room holds fund records and several rejected proposals.'] },
    { id: 'print-room', name: 'Print room', description: ['Lottie’s corrected programme hangs beside the printing press.'] },
    { id: 'delivery-desk', name: 'Delivery desk', description: ['Stamped delivery receipts sit in separate morning and afternoon piles.'] },
    { id: 'committee-room', name: 'Committee room', description: ['A duck-shaped paperweight holds three case files together.'] },
    { id: 'loading-yard', name: 'Loading yard', description: ['Fresh handcart tracks cross the gravel behind the hall.'] },
    { id: 'parcel-store', name: 'Parcel store', description: ['Brown paper, string and a repair label fill the shelves.'] },
    { id: 'clock-shop', name: 'Clock shop', description: ['Several clocks tick while Kit waits for someone to ask the right questions.'] },
    { id: 'tool-bench', name: 'Tool bench', description: ['Wood splinters and a brass hinge sit beneath a bright work light.'] },
    { id: 'caretaker-cupboard', name: 'Caretaker cupboard', description: ['A sturdy padlock secures repaired hall equipment.'] },
    { id: 'witness-court', name: 'Witness court', description: ['A bench between the hall and clock shop looks across the route to both buildings.'] },
    { id: 'garden-path', name: 'Garden path', description: ['A short path leads through wet leaves back to the hall.'] },
    {
      id: 'tea-platform',
      name: 'Tea platform',
      description: ['The tea is ready, but nobody can open the event without the handbell.'],
      descriptionVariants: [
        {
          conditions: { stepsDone: ['ask-ada-openly'] },
          text: ['The tea is ready. Ada has stayed part of the open discussion, so the evidence can be set beside every suspicion.'],
        },
        {
          conditions: { stepsDone: ['keep-suspicion-quiet'] },
          text: ['The tea is ready. Ada has let the records answer the suspicion without turning the kitchen question into a public claim.'],
        },
      ],
    },
  ],
  exits: linkedExits([
    'village-hall', 'baker-kitchen', 'pantry-landing', 'treasurer-office',
    'roof-ledger-room', 'print-room', 'delivery-desk', 'committee-room',
    'loading-yard', 'parcel-store', 'witness-court', 'clock-shop',
    'tool-bench', 'caretaker-cupboard', 'garden-path', 'tea-platform',
  ]),
  characters: [
    {
      id: 'ada', name: 'Ada Purl', placeId: 'baker-kitchen',
      description: ['Ada checks a batch of buns that finished in uneven colour.'],
      motive: ['A late opening might hide one dark batch from the first round of serving.'],
      conversations: [
        { id: 'delay', label: 'Her timing', aliases: ['delay', 'buns'], response: ['A later start might hide one dark batch, but six other trays would be ruined. The oven record will show you.'] },
        {
          id: 'ask-openly', label: 'Ask Ada openly', aliases: ['ask Ada', 'share suspicion'],
          choiceStepId: 'ask-ada-openly',
          response: ['Ask me in front of the records. I want each doubt checked while everyone can hear what the facts do and do not prove.'],
        },
        {
          id: 'keep-quiet', label: 'Keep suspicion quiet', aliases: ['quiet suspicion', 'records first'],
          choiceStepId: 'keep-suspicion-quiet',
          response: ['Keep the early suspicion private while the three possible reasons are checked. I do not want a fair question turned into a verdict.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'ask-ada-openly',
          summary: ['Ada said the handbell suspicion should be checked openly.'],
        },
        {
          sourceStepId: 'keep-suspicion-quiet',
          summary: ['Ada said the suspicion should stay quiet while the records are checked.'],
        },
      ],
    },
    {
      id: 'oswin', name: 'Oswin Brill', placeId: 'treasurer-office',
      description: ['Oswin manages the hall’s accounts and keeps twelve red pencils in a neat row.'],
      motive: ['He wants to sell the old handbell to help pay for the leaking roof.'],
      conversations: [
        { id: 'sale', label: 'The handbell sale', aliases: ['sale', 'roof'], response: ['I wanted the sale because of the roof, but the committee rejected it. The written decision is in the roof records.'] },
      ],
    },
    {
      id: 'lottie', name: 'Lottie Scone', placeId: 'print-room',
      description: ['Lottie compares the corrected programme with the first printed copy.'],
      motive: ['A late opening might distract from a wrong date on the programme.'],
      conversations: [
        { id: 'date', label: 'The printed date', aliases: ['programme', 'mistake'], response: ['The first date was wrong. I fixed it and sent every corrected copy before the handbell disappeared. Check the receipt.'] },
      ],
    },
    {
      id: 'kit', name: 'Kit Vale', placeId: 'clock-shop',
      description: ['Kit has fresh brass dust on one glove and waits while you examine the repair records.'],
      motive: ['He knew the handbell needed urgent safety work after the morning inspection.'],
      conversations: [
        {
          id: 'bell', label: 'The missing handbell', aliases: ['repair', 'handover'],
          response: ['I can explain the repair, but first follow the route, the witness and the safety check. Those records should carry the case.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['ask-ada-openly'] },
              text: ['You brought Ada’s concern into the open, so I will place the repair record beside it. The route, witness and safety check should carry the case.'],
            },
            {
              conditions: { stepsDone: ['keep-suspicion-quiet'] },
              text: ['You kept the concern measured, so I will keep to the route, witness and safety record before offering any account.'],
            },
          ],
        },
        {
          id: 'hear-account', label: 'Hear Kit’s account', aliases: ['hear Kit out', 'Kit account'],
          choiceStepId: 'hear-kit-account',
          response: ['The inspection marked the grip unsafe. I arranged the same-day repair and paid from my own pocket so the handbell would be ready without an argument over delay.'],
        },
        {
          id: 'repair-facts', label: 'Ask for the repair facts', aliases: ['repair facts', 'facts first'],
          choiceStepId: 'ask-kit-for-facts',
          response: ['The parcel route, witness, inspection mark and payment record establish the urgent repair. I will keep my account to those records until they are complete.'],
        },
        {
          id: 'thank-kit', label: 'Thank Kit for acting safely',
          aliases: ['thank Kit', 'safe action'],
          choiceStepId: 'thank-kit-for-safety',
          response: ['Thank you. I will make the safety reason plain and keep the route and witness records beside the repair.'],
        },
        {
          id: 'repair-rule', label: 'Set a formal repair rule',
          aliases: ['formal rule', 'report repairs'],
          choiceStepId: 'set-repair-reporting-rule',
          response: ['A written rule would help. The next urgent repair should show its reason, authorisation and safe return on one form.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'hear-kit-account',
          summary: ['Kit said the unsafe inspection mark led him to arrange and pay for a same-day repair.'],
        },
        {
          sourceStepId: 'ask-kit-for-facts',
          summary: ['Kit said the route, witness, inspection and payment records should establish the repair.'],
        },
        {
          sourceStepId: 'thank-kit-for-safety',
          summary: ['Kit agreed to explain the safety reason alongside the route and witness records.'],
        },
        {
          sourceStepId: 'set-repair-reporting-rule',
          summary: ['Kit agreed that future urgent repairs should record their reason, authorisation and safe return.'],
        },
      ],
    },
  ],
  items: [
    { id: 'motive-notes', placeId: 'village-hall', name: 'Motive notes', description: ['Three cards list the possible reasons you need to test against the hall records.'], reading: ['Three cards list the possible reasons and questions to check against the hall records.'] },
    { id: 'repair-file', placeId: 'loading-yard', name: 'Repair file', description: ['The folder brings together the parcel, witness, inspection and storage records.'], reading: ['This folder holds papers for following the handbell and its repair.'] },
    { id: 'repaired-handbell', name: 'Repaired handbell', description: ['The old handbell now has a solid grip and no loose brass.'] },
  ],
  clues: [
    { id: 'oven-window', placeId: 'pantry-landing', name: 'Oven window', text: ['Ada’s trays must be served at the planned time. Six complete trays will lose quality if the start is delayed.'] },
    { id: 'rejected-sale', placeId: 'roof-ledger-room', name: 'Rejected sale', text: ['The committee minute rejects Oswin’s sale proposal and withholds authority before the handbell disappears.'] },
    { id: 'delivery-proof', placeId: 'delivery-desk', name: 'Delivery proof', text: ['The corrected programmes arrived at the hall before the handbell went missing.'] },
    { id: 'cart-marks', placeId: 'loading-yard', name: 'Cart marks', text: ['The fresh handcart tracks lead from the hall towards the clock shop.'] },
    { id: 'clock-sighting', placeId: 'witness-court', name: 'Clock-shop sighting', text: ['A gardener saw Kit carry a marked crate into the clock shop at nine.'] },
    { id: 'inspection-mark', placeId: 'tool-bench', name: 'Inspection mark', text: ['Kit marked the splitting grip as unsafe after a children’s class used the handbell.'] },
    { id: 'cupboard-docket', placeId: 'caretaker-cupboard', name: 'Cupboard docket', text: ['The docket records the repaired handbell here, ready for a safe return.'] },
  ],
  puzzles: [
    {
      id: 'clear-ada', placeId: 'pantry-landing', family: 'compare-clues',
      prompt: ['Use the Motive notes to compare them with the oven window and check Ada’s possible reason.'],
      completion: ['A delay would spoil six trays, not protect one bun. Ada needed afternoon tea to start on time.'],
    },
    {
      id: 'clear-oswin', placeId: 'roof-ledger-room', family: 'compare-clues',
      prompt: ['Use the Motive notes to compare them with the rejected sale and check whether Oswin could act on it.'],
      completion: ['Oswin wanted the sale, but the written refusal left him without authority to move or sell the handbell.'],
    },
    {
      id: 'clear-lottie', placeId: 'delivery-desk', family: 'compare-clues',
      prompt: ['Use the Motive notes to compare them with the delivery proof and check Lottie’s printing theory.'],
      completion: ['Lottie corrected and delivered every programme before the handbell vanished. Hiding it could not undo the mistake.'],
    },
    {
      id: 'trace-cart', placeId: 'loading-yard', family: 'use-item',
      prompt: ['Use the Repair file to compare it with the cart marks and follow the marked parcel.'],
      completion: ['A wrapped, handbell-sized parcel left the hall for the clock shop. You now know its route.'],
    },
    {
      id: 'identify-kit', placeId: 'witness-court', family: 'compare-clues',
      prompt: ['Use the Repair file to compare it with the clock-shop sighting and identify the carrier.'],
      completion: ['The gardener saw Kit carry the marked parcel into the clock shop at nine. You now know who carried it, but the reason still needs proof.'],
    },
    {
      id: 'prove-safety-reason', placeId: 'tool-bench', family: 'compare-clues',
      prompt: ['Use the Repair file to compare it with the inspection mark and explain why the handbell moved.'],
      completion: ['Kit marked the grip as unsafe. He moved the handbell for repair to stop the brass head slipping loose during use.'],
    },
    {
      id: 'open-equipment-cupboard', placeId: 'caretaker-cupboard', family: 'use-item',
      prompt: ['Use the Repair file to compare it with the cupboard docket and recover the repaired handbell.'],
      completion: ['You recover the repaired handbell from its safe wrapping. Only the return and explanation remain.'],
    },
    {
      id: 'ring-handbell', placeId: 'tea-platform', family: 'use-item',
      prompt: ['Use the Repaired handbell when the evidence is ready and you are at the tea platform.'],
      completion: ['You explain what each record proved, return the repaired handbell and ring it to start afternoon tea.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'bramble-bell-medium',
      name: 'The Handbell Evidence',
      introduction: ['The Bramble Hall handbell has gone missing before afternoon tea. Find out who moved it and why. Check Ada’s baking, Oswin’s accounts and Lottie’s delivery records before you follow the handbell itself.'],
      lengths: {
        short: { placeIds: [], requiredStepIds: [] },
        medium: {
          placeIds: [
            'village-hall', 'baker-kitchen', 'pantry-landing', 'treasurer-office',
            'roof-ledger-room', 'print-room', 'delivery-desk', 'committee-room',
            'loading-yard', 'parcel-store', 'clock-shop', 'tool-bench',
            'caretaker-cupboard', 'witness-court', 'garden-path', 'tea-platform',
          ],
          requiredStepIds: [
            'clear-ada', 'clear-oswin', 'clear-lottie', 'trace-cart',
            'identify-kit', 'prove-safety-reason', 'open-equipment-cupboard', 'ring-handbell',
          ],
        },
        long: { placeIds: [], requiredStepIds: [] },
      },
      dependencies: {
        'clear-ada': [],
        'clear-oswin': [],
        'clear-lottie': [],
        'trace-cart': ['clear-ada', 'clear-oswin', 'clear-lottie'],
        'identify-kit': ['trace-cart'],
        'prove-safety-reason': ['identify-kit'],
        'open-equipment-cupboard': ['prove-safety-reason'],
        'ring-handbell': ['open-equipment-cupboard'],
      },
      endingIds: [
        'bell-evidence-converged',
        'bell-evidence-converged-with-thanks',
        'bell-evidence-converged-with-rule',
      ],
    },
  ],
  endings: [
    {
      id: 'bell-evidence-converged',
      conditions: {},
      text: ['Ada’s records show why a delay would hurt her. Oswin’s rejected proposal blocks a sale, and Lottie’s delivery receipt ends the printing theory. The parcel route and witness identify Kit as the person who carried the handbell. The safety record shows why he moved it: its grip could let the brass head slip loose. You bring it back repaired and ring it to start afternoon tea. Ada gives Kit a proper bun for taking the safety risk seriously.'],
    },
    {
      id: 'bell-evidence-converged-with-thanks',
      conditions: { stepsDone: ['thank-kit-for-safety'] },
      text: [
        'Ada’s records show why a delay would hurt her. Oswin’s rejected proposal blocks a sale, and Lottie’s delivery receipt ends the printing theory. The parcel route and witness identify Kit as the person who carried the handbell. The safety record shows why he moved it: its grip could let the brass head slip loose. You bring it back repaired and ring it to start afternoon tea. Ada gives Kit a proper bun for taking the safety risk seriously.',
        ' The committee thanks Kit for acting before the danger and places the full repair record beside the invitation.',
      ],
    },
    {
      id: 'bell-evidence-converged-with-rule',
      conditions: { stepsDone: ['set-repair-reporting-rule'] },
      text: [
        'Ada’s records show why a delay would hurt her. Oswin’s rejected proposal blocks a sale, and Lottie’s delivery receipt ends the printing theory. The parcel route and witness identify Kit as the person who carried the handbell. The safety record shows why he moved it: its grip could let the brass head slip loose. You bring it back repaired and ring it to start afternoon tea. Ada gives Kit a proper bun for taking the safety risk seriously.',
        ' The committee records a clear repair rule for urgent safety work and logs Kit’s return route for future use.',
      ],
    },
  ],
  solution: {
    steps: [
      {
        id: 'clear-ada', placeId: 'pantry-landing',
        conditions: { itemsHeld: ['motive-notes'], cluesRevealed: ['oven-window'] },
        effects: [],
      },
      {
        id: 'clear-oswin', placeId: 'roof-ledger-room',
        conditions: { itemsHeld: ['motive-notes'], cluesRevealed: ['rejected-sale'] },
        effects: [],
      },
      {
        id: 'clear-lottie', placeId: 'delivery-desk',
        conditions: { itemsHeld: ['motive-notes'], cluesRevealed: ['delivery-proof'] },
        effects: [],
      },
      {
        id: 'trace-cart', placeId: 'loading-yard',
        conditions: {
          itemsHeld: ['repair-file'], cluesRevealed: ['cart-marks'],
          stepsDone: ['clear-ada', 'clear-oswin', 'clear-lottie'],
        },
        effects: [],
      },
      {
        id: 'identify-kit', placeId: 'witness-court',
        conditions: {
          itemsHeld: ['repair-file'], cluesRevealed: ['clock-sighting'],
          stepsDone: ['trace-cart'],
        },
        effects: [],
      },
      {
        id: 'prove-safety-reason', placeId: 'tool-bench',
        conditions: {
          itemsHeld: ['repair-file'], cluesRevealed: ['inspection-mark'],
          stepsDone: ['identify-kit'],
        },
        effects: [],
      },
      {
        id: 'open-equipment-cupboard', placeId: 'caretaker-cupboard',
        conditions: {
          itemsHeld: ['repair-file'], cluesRevealed: ['cupboard-docket'],
          stepsDone: ['prove-safety-reason'],
        },
        effects: [{ kind: 'give-item', itemId: 'repaired-handbell' }],
      },
      {
        id: 'ring-handbell', placeId: 'tea-platform',
        conditions: {
          itemsHeld: ['repaired-handbell'],
          stepsDone: ['open-equipment-cupboard'],
        },
        effects: [],
      },
      {
        id: 'ask-ada-openly', placeId: 'baker-kitchen',
        conditions: {}, effects: [], choiceId: 'ada-suspicion',
      },
      {
        id: 'keep-suspicion-quiet', placeId: 'baker-kitchen',
        conditions: {}, effects: [], choiceId: 'ada-suspicion',
      },
      {
        id: 'hear-kit-account', placeId: 'clock-shop',
        conditions: {
          stepsDone: ['identify-kit'],
          choicesMade: ['ada-suspicion'],
        },
        effects: [], choiceId: 'kit-account',
      },
      {
        id: 'ask-kit-for-facts', placeId: 'clock-shop',
        conditions: {
          stepsDone: ['identify-kit'],
          choicesMade: ['ada-suspicion'],
        },
        effects: [], choiceId: 'kit-account',
      },
      {
        id: 'thank-kit-for-safety', placeId: 'clock-shop',
        conditions: { choicesMade: ['ada-suspicion', 'kit-account'] },
        effects: [], choiceId: 'kit-treatment',
      },
      {
        id: 'set-repair-reporting-rule', placeId: 'clock-shop',
        conditions: { choicesMade: ['ada-suspicion', 'kit-account'] },
        effects: [], choiceId: 'kit-treatment',
      },
    ],
    goal: {
      placeId: 'tea-platform',
      conditions: {
        stepsDone: [
          'clear-ada', 'clear-oswin', 'clear-lottie', 'trace-cart',
          'identify-kit', 'prove-safety-reason', 'open-equipment-cupboard', 'ring-handbell',
        ],
      },
    },
  },
} as const satisfies ContentPack;

const brambleBellLongPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-hall',
  places: [
    { id: 'village-hall', name: 'Village hall', description: ['The handbell is missing from the wall, and the afternoon schedule cannot continue.'] },
    { id: 'baker-kitchen', name: 'Baker kitchen', description: ['Ada checks three batches while one dark bun waits on its own tray.'] },
    { id: 'cooling-room', name: 'Cooling room', description: ['Every tray has a cooling and serving time written on its card.'] },
    { id: 'pantry-landing', name: 'Pantry landing', description: ['Customer orders hang beside the hall’s serving clock.'] },
    { id: 'treasurer-office', name: 'Treasurer office', description: ['Oswin has marked every roof leak on a plan pinned above the accounts.'] },
    { id: 'roof-ledger-room', name: 'Roof ledger room', description: ['Roof estimates and a rejected handbell-sale proposal fill the shelves.'] },
    { id: 'accounts-desk', name: 'Accounts desk', description: ['The cash box is in one drawer. The document giving sale authority is in another place entirely.'] },
    { id: 'print-room', name: 'Print room', description: ['Lottie waits beside the press while the corrected pages dry.'] },
    { id: 'proof-bench', name: 'Proof bench', description: ['A damaged date plate sits beside its corrected replacement.'] },
    { id: 'delivery-desk', name: 'Delivery desk', description: ['Each programme stack has a signed receipt from the morning delivery.'] },
    { id: 'committee-room', name: 'Committee room', description: ['Three evidence folders lie on the table. None of them answers the whole case.'] },
    { id: 'loading-yard', name: 'Loading yard', description: ['A chalk-marked handcart route begins at the hall store and heads towards the village.'] },
    { id: 'parcel-store', name: 'Parcel store', description: ['An empty crate carries the same marks as the handcart parcel.'] },
    { id: 'repair-desk', name: 'Repair desk', description: ['The booking ledger records a same-day handbell repair in Kit’s writing.'] },
    { id: 'witness-court', name: 'Witness court', description: ['The bench gives a clear view of the route between the hall and clock shop.'] },
    { id: 'clock-shop', name: 'Clock shop', description: ['The workshop clocks tick while Kit waits for the evidence to be checked.'] },
    { id: 'inspection-alcove', name: 'Inspection alcove', description: ['A bright magnifier shows each crack in a sample of old wood.'] },
    { id: 'tool-bench', name: 'Tool bench', description: ['Clamp marks and fresh varnish show careful work on a repaired wooden grip.'] },
    { id: 'caretaker-cupboard', name: 'Caretaker cupboard', description: ['A crate of repaired equipment sits behind the cleaning supplies.'] },
    { id: 'music-corner', name: 'Music corner', description: ['The spare triangle sits quietly beside the unused music stands.'] },
    { id: 'kitchen-passage', name: 'Kitchen passage', description: ['Warm air carries the smell of tea towards the hall.'] },
    { id: 'garden-path', name: 'Garden path', description: ['A short path returns from the workshop side of the hall.'] },
    { id: 'judges-table', name: 'Judges table', description: ['The event organisers have three pencils ready and no handbell.'] },
    {
      id: 'tea-platform',
      name: 'Tea platform',
      description: ['The handbell stand waits beside the first pot of tea.'],
      descriptionVariants: [
        {
          conditions: { stepsDone: ['ask-ada-openly'] },
          text: ['The handbell stand waits beside the first pot of tea. Ada hears the complete open account alongside the evidence that cleared her, Oswin and Lottie.'],
        },
        {
          conditions: { stepsDone: ['keep-suspicion-quiet'] },
          text: ['The handbell stand waits beside the first pot of tea. Ada watches the quiet suspicion give way to the complete record without a name being guessed in advance.'],
        },
      ],
    },
  ],
  exits: [
    ...forwardExits(
      ['village-hall', 'baker-kitchen', 'cooling-room', 'pantry-landing', 'village-hall'],
      ['cooling-room-pantry-landing', 'pantry-landing-village-hall'],
    ),
    ...forwardExits(
      ['village-hall', 'treasurer-office', 'roof-ledger-room', 'accounts-desk', 'village-hall'],
      ['roof-ledger-room-accounts-desk', 'accounts-desk-village-hall'],
    ),
    ...forwardExits(
      ['village-hall', 'print-room', 'proof-bench', 'delivery-desk', 'village-hall'],
      ['proof-bench-delivery-desk', 'delivery-desk-village-hall'],
    ),
    ...forwardExits([
      'village-hall', 'committee-room', 'loading-yard', 'parcel-store',
      'repair-desk', 'witness-court', 'clock-shop', 'inspection-alcove',
      'tool-bench', 'caretaker-cupboard', 'music-corner', 'kitchen-passage',
      'garden-path', 'judges-table', 'tea-platform',
    ], [
      'loading-yard-parcel-store',
      'repair-desk-witness-court',
      'witness-court-clock-shop',
      'inspection-alcove-tool-bench',
      'caretaker-cupboard-music-corner',
    ]),
  ],
  characters: [
    {
      id: 'ada', name: 'Ada Purl', placeId: 'baker-kitchen',
      description: ['Ada has baked for the hall for twenty years and knows exactly how long each tray can wait.'],
      motive: ['A late start might hide one overcooked batch before the first guests arrived.'],
      conversations: [
        { id: 'batch', label: 'The dark batch', aliases: ['delay', 'buns'], response: ['One batch went too dark, but a delay would spoil the later trays too. Check the timing cards and the customer orders.'] },
        {
          id: 'ask-openly', label: 'Ask Ada openly', aliases: ['ask Ada', 'share suspicion'],
          choiceStepId: 'ask-ada-openly',
          response: ['Put every possible reason on the table, including mine, then test each one. I would rather answer a clear question than inherit a quiet verdict.'],
        },
        {
          id: 'keep-quiet', label: 'Keep suspicion quiet', aliases: ['quiet suspicion', 'records first'],
          choiceStepId: 'keep-suspicion-quiet',
          response: ['Keep the early list private while timing, authority and delivery are tested. A possible reason is not a finding, and it should not become a hall rumour.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'ask-ada-openly',
          summary: ['Ada said the handbell suspicion should be checked openly.'],
        },
        {
          sourceStepId: 'keep-suspicion-quiet',
          summary: ['Ada said the suspicion should stay quiet while the records are checked.'],
        },
      ],
    },
    {
      id: 'oswin', name: 'Oswin Brill', placeId: 'treasurer-office',
      description: ['Oswin watches the leaking roof as closely as the hall accounts.'],
      motive: ['Selling the handbell could pay for a roof repair and balance the accounts.'],
      conversations: [
        { id: 'authority', label: 'Sale authority', aliases: ['roof', 'sale'], response: ['I wanted the sale because of the roof. Wanting it was not enough, though. The committee refused the authority I needed.'] },
      ],
    },
    {
      id: 'lottie', name: 'Lottie Scone', placeId: 'print-room',
      description: ['Lottie checks the damaged date plate against every corrected programme.'],
      motive: ['A delayed afternoon might distract from the wrong date printed on the first programme.'],
      conversations: [
        { id: 'delivery', label: 'The corrected date', aliases: ['programme', 'printing'], response: ['The bad plate is still here, but the corrected copies left hours before the handbell disappeared. The delivery receipt records it.'] },
      ],
    },
    {
      id: 'kit', name: 'Kit Vale', placeId: 'clock-shop',
      description: ['Kit has brass dust on one sleeve and a repaired hinge laid out on the bench.'],
      motive: ['He found a dangerous split during the inspection and arranged urgent repair work.'],
      conversations: [
        {
          id: 'safety', label: 'The repair', aliases: ['bell', 'safety'],
          response: ['I will explain when the evidence is complete. First prove who carried it, then check why the repair could not wait.'],
          responseVariants: [
            {
              conditions: { stepsDone: ['ask-ada-openly'] },
              text: ['You asked Ada to test every possible reason openly. I will give you an equally clear account once the carrier, booking and hazard records are complete.'],
            },
            {
              conditions: { stepsDone: ['keep-suspicion-quiet'] },
              text: ['You kept each possible reason private until it was tested. I will do the same with the carrier, booking and hazard records before giving my account.'],
            },
          ],
        },
        {
          id: 'hear-account', label: 'Hear Kit’s account', aliases: ['hear Kit out', 'Kit account'],
          choiceStepId: 'hear-kit-account',
          response: ['The split grip made the handbell unsafe. I booked the urgent work, paid for it and carried the wrapped handbell after the morning inspection.'],
        },
        {
          id: 'repair-facts', label: 'Ask for the repair facts', aliases: ['repair facts', 'facts first'],
          choiceStepId: 'ask-kit-for-facts',
          response: ['The booking, route and witness identify the carrier and repair. The split-grip record still has to prove why I could not wait for a later committee meeting.'],
        },
        {
          id: 'thank-kit', label: 'Thank Kit for acting safely',
          aliases: ['thank Kit', 'safe action'],
          choiceStepId: 'thank-kit-for-safety',
          response: ['Thank you. I will place the full route, booking and hazard record before the committee and explain where the urgency came from.'],
        },
        {
          id: 'repair-rule', label: 'Set a formal repair rule',
          aliases: ['formal rule', 'report repairs'],
          choiceStepId: 'set-repair-reporting-rule',
          response: ['Use a single urgent-repair form for authorisation, transport and safe return. The next person should not have to choose between silence and a long delay.'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'hear-kit-account',
          summary: ['Kit said the unsafe split led him to book, pay for and carry out the urgent handbell repair.'],
        },
        {
          sourceStepId: 'ask-kit-for-facts',
          summary: ['Kit said the booking, route and witness proved the repair, while the split-grip record proved the urgency.'],
        },
        {
          sourceStepId: 'thank-kit-for-safety',
          summary: ['Kit agreed to present the route, booking and hazard records to explain his safe action.'],
        },
        {
          sourceStepId: 'set-repair-reporting-rule',
          summary: ['Kit agreed to use one written form for urgent authorisation, transport and safe return.'],
        },
      ],
    },
  ],
  items: [
    { id: 'motive-dossier', placeId: 'village-hall', name: 'Motive dossier', description: ['This folder holds the three possible reasons and the questions needed to test each one.'], reading: ['This folder lists the three possible reasons and questions to check against the records.'] },
    { id: 'repair-dossier', placeId: 'loading-yard', name: 'Repair dossier', description: ['This folder brings together the handcart, booking, witness and safety records.'], reading: ['This folder holds papers for following the handbell and its repair.'] },
    { id: 'repaired-handbell', name: 'Repaired handbell', description: ['The Bramble Hall handbell is safe to use after its grip repair.'] },
  ],
  clues: [
    { id: 'batch-times', placeId: 'cooling-room', name: 'Batch times', text: ['Ada’s trays stay fresh only inside the serving window printed on each timing card.'] },
    { id: 'customer-orders', placeId: 'pantry-landing', name: 'Customer orders', text: ['Six full trays are booked for the planned start time. A delay would put all six past their best.'] },
    { id: 'roof-proposal', placeId: 'roof-ledger-room', name: 'Roof proposal', text: ['Oswin proposed selling the handbell to pay for roof work and balance the accounts.'] },
    { id: 'sale-refusal', placeId: 'accounts-desk', name: 'Sale refusal', text: ['The signed refusal withholds the key, receipt and authority Oswin would need to remove or sell the handbell.'] },
    { id: 'damaged-date-plate', placeId: 'proof-bench', name: 'Damaged date plate', text: ['The first programme plate printed the wrong date. It shows why Lottie might have wanted to delay the opening.'] },
    { id: 'programme-receipt', placeId: 'delivery-desk', name: 'Programme receipt', text: ['The corrected programmes reached the hall before the handbell disappeared.'] },
    { id: 'cart-chalk', placeId: 'loading-yard', name: 'Cart chalk', text: ['The chalk mark and parcel height match the handbell’s missing transport crate.'] },
    { id: 'repair-booking', placeId: 'repair-desk', name: 'Repair booking', text: ['Kit booked a same-day wooden-handle repair and paid the invoice himself.'] },
    { id: 'carrier-witness', placeId: 'witness-court', name: 'Carrier witness', text: ['A gardener saw Kit push a marked parcel from the hall towards the clock shop.'] },
    { id: 'split-grip', placeId: 'inspection-alcove', name: 'Split grip', text: ['A deep split beside the brass hinge could let the handbell head come loose while someone swings it.'] },
    { id: 'cupboard-docket', placeId: 'caretaker-cupboard', name: 'Cupboard docket', text: ['The docket records the repaired handbell in this cupboard, ready to return.'] },
  ],
  puzzles: [
    {
      id: 'test-oven-window', placeId: 'cooling-room', family: 'compare-clues',
      prompt: ['Use the Motive dossier to compare it with the batch times and check Ada’s timing.'],
      completion: ['The timing cards show that a delay would harm most of Ada’s trays. This weakens the theory, but it does not finish it.'],
    },
    {
      id: 'test-bakery-priority', placeId: 'pantry-landing', family: 'compare-clues',
      prompt: ['Use the Motive dossier to compare it with the customer orders and finish checking Ada’s possible reason.'],
      completion: ['Ada needed the handbell on time to serve six ordered trays. Hiding it would hurt her work, so this reason does not fit.'],
    },
    {
      id: 'test-sale-proposal', placeId: 'roof-ledger-room', family: 'compare-clues',
      prompt: ['Use the Motive dossier to compare it with the roof proposal and check Oswin’s possible reason.'],
      completion: ['Oswin genuinely wanted the handbell sold. That makes his reason plausible rather than ending the question.'],
    },
    {
      id: 'test-sale-authority', placeId: 'accounts-desk', family: 'compare-clues',
      prompt: ['Use the Motive dossier to compare it with the sale refusal and test whether Oswin could carry out the sale.'],
      completion: ['The refusal left Oswin without the key, approval or authority. Having a reason does not mean he could take the handbell.'],
    },
    {
      id: 'test-printing-mistake', placeId: 'proof-bench', family: 'compare-clues',
      prompt: ['Use the Motive dossier to compare it with the damaged date plate and check Lottie’s possible reason.'],
      completion: ['Lottie did have a reason to hide the bad date. That fact only explains the concern, not the missing handbell.'],
    },
    {
      id: 'test-programme-delivery', placeId: 'delivery-desk', family: 'compare-clues',
      prompt: ['Use the Motive dossier to compare it with the programme receipt and test Lottie’s timing.'],
      completion: ['Lottie corrected and delivered the programmes before the handbell vanished. Taking it later could not hide the mistake.'],
    },
    {
      id: 'trace-repair-parcel', placeId: 'loading-yard', family: 'use-item',
      prompt: ['Use the Repair dossier to compare it with the cart chalk and follow the marked parcel.'],
      completion: ['The handbell-sized parcel travelled from the hall store to the repair workshop. Its route is proved.'],
    },
    {
      id: 'match-repair-booking', placeId: 'repair-desk', family: 'use-item',
      prompt: ['Use the Repair dossier to compare it with the repair booking and find who arranged the work.'],
      completion: ['Kit booked the repair and paid for it himself. The booking identifies the organiser, not yet the carrier or the reason.'],
    },
    {
      id: 'identify-carrier', placeId: 'witness-court', family: 'compare-clues',
      prompt: ['Use the Repair dossier to compare it with the carrier witness and identify who moved the parcel.'],
      completion: ['Kit carried the marked parcel from the hall to the clock shop. One part of the question is now proved.'],
    },
    {
      id: 'prove-safety-hazard', placeId: 'inspection-alcove', family: 'compare-clues',
      prompt: ['Use the Repair dossier to compare it with the split grip and explain why the handbell moved.'],
      completion: ['The split could let the handbell head come loose. Kit moved it before afternoon tea to remove the danger.'],
    },
    {
      id: 'recover-bell', placeId: 'caretaker-cupboard', family: 'use-item',
      prompt: ['Use the Repair dossier to compare it with the cupboard docket and recover the handbell.'],
      completion: ['You recover the safely repaired handbell. Now you can return it and give the complete explanation.'],
    },
    {
      id: 'ring-handbell', placeId: 'tea-platform', family: 'use-item',
      prompt: ['Use the Repaired handbell when your explanation is ready and you are at the tea platform.'],
      completion: ['You explain the reasons you ruled out, identify Kit as the person who carried the handbell and show why the repair was urgent. Then you ring it.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'bramble-bell-long',
      name: 'The Handbell and Three Possible Reasons',
      introduction: ['The Bramble Hall handbell has vanished before the busiest afternoon tea of the season. Find out who moved it and why. Test each possible reason in full, then follow the surviving evidence to the handbell and bring it back safely.'],
      lengths: {
        short: { placeIds: [], requiredStepIds: [] },
        medium: { placeIds: [], requiredStepIds: [] },
        long: {
          placeIds: [
            'village-hall', 'baker-kitchen', 'cooling-room', 'pantry-landing',
            'treasurer-office', 'roof-ledger-room', 'accounts-desk', 'print-room',
            'proof-bench', 'delivery-desk', 'committee-room', 'loading-yard',
            'parcel-store', 'repair-desk', 'witness-court', 'clock-shop',
            'inspection-alcove', 'tool-bench', 'caretaker-cupboard', 'music-corner',
            'kitchen-passage', 'garden-path', 'judges-table', 'tea-platform',
          ],
          requiredStepIds: [
            'test-oven-window', 'test-bakery-priority', 'test-sale-proposal',
            'test-sale-authority', 'test-printing-mistake', 'test-programme-delivery',
            'trace-repair-parcel', 'match-repair-booking', 'identify-carrier',
            'prove-safety-hazard', 'recover-bell', 'ring-handbell',
          ],
        },
      },
      dependencies: {
        'test-oven-window': [],
        'test-bakery-priority': ['test-oven-window'],
        'test-sale-proposal': [],
        'test-sale-authority': ['test-sale-proposal'],
        'test-printing-mistake': [],
        'test-programme-delivery': ['test-printing-mistake'],
        'trace-repair-parcel': [
          'test-bakery-priority', 'test-sale-authority', 'test-programme-delivery',
        ],
        'match-repair-booking': ['trace-repair-parcel'],
        'identify-carrier': ['match-repair-booking'],
        'prove-safety-hazard': ['identify-carrier'],
        'recover-bell': ['prove-safety-hazard'],
        'ring-handbell': ['recover-bell'],
      },
      endingIds: [
        'all-motives-tested',
        'all-motives-tested-with-thanks',
        'all-motives-tested-with-rule',
      ],
    },
  ],
  endings: [
    {
      id: 'all-motives-tested',
      conditions: {},
      text: ['Ada’s timing, Oswin’s accounts and Lottie’s printing each offer a reason at first, then fail when you compare the facts. The parcel route, booking and witness show that Kit carried the handbell. The split grip proves he moved it before afternoon tea to prevent an injury. You bring it back repaired and ring it to start afternoon tea. Kit admits that he hid the repair because he feared debate would leave the handbell unsafe for too long. The committee gives him a biscuit and a short form for future repairs.'],
    },
    {
      id: 'all-motives-tested-with-thanks',
      conditions: { stepsDone: ['thank-kit-for-safety'] },
      text: [
        'Ada’s timing, Oswin’s accounts and Lottie’s printing each offer a reason at first, then fail when you compare the facts. The parcel route, booking and witness show that Kit carried the handbell. The split grip proves he moved it before afternoon tea to prevent an injury. You bring it back repaired and ring it to start afternoon tea. Kit admits that he hid the repair because he feared debate would leave the handbell unsafe for too long. The committee gives him a biscuit and a short form for future repairs.',
        ' The committee thanks Kit for acting before the danger and keeps the complete route, booking and hazard proof in the hall record.',
      ],
    },
    {
      id: 'all-motives-tested-with-rule',
      conditions: { stepsDone: ['set-repair-reporting-rule'] },
      text: [
        'Ada’s timing, Oswin’s accounts and Lottie’s printing each offer a reason at first, then fail when you compare the facts. The parcel route, booking and witness show that Kit carried the handbell. The split grip proves he moved it before afternoon tea to prevent an injury. You bring it back repaired and ring it to start afternoon tea. Kit admits that he hid the repair because he feared debate would leave the handbell unsafe for too long. The committee gives him a biscuit and a short form for future repairs.',
        ' The committee records a clear repair rule for urgent safety work, with one form covering reason, authorisation, transport and return.',
      ],
    },
  ],
  solution: {
    steps: [
      {
        id: 'test-oven-window', placeId: 'cooling-room',
        conditions: { itemsHeld: ['motive-dossier'], cluesRevealed: ['batch-times'] },
        effects: [{ kind: 'unlock-exit', exitId: 'cooling-room-pantry-landing' }],
      },
      {
        id: 'test-bakery-priority', placeId: 'pantry-landing',
        conditions: {
          itemsHeld: ['motive-dossier'], cluesRevealed: ['customer-orders'],
          stepsDone: ['test-oven-window'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'pantry-landing-village-hall' }],
      },
      {
        id: 'test-sale-proposal', placeId: 'roof-ledger-room',
        conditions: { itemsHeld: ['motive-dossier'], cluesRevealed: ['roof-proposal'] },
        effects: [{ kind: 'unlock-exit', exitId: 'roof-ledger-room-accounts-desk' }],
      },
      {
        id: 'test-sale-authority', placeId: 'accounts-desk',
        conditions: {
          itemsHeld: ['motive-dossier'], cluesRevealed: ['sale-refusal'],
          stepsDone: ['test-sale-proposal'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'accounts-desk-village-hall' }],
      },
      {
        id: 'test-printing-mistake', placeId: 'proof-bench',
        conditions: { itemsHeld: ['motive-dossier'], cluesRevealed: ['damaged-date-plate'] },
        effects: [{ kind: 'unlock-exit', exitId: 'proof-bench-delivery-desk' }],
      },
      {
        id: 'test-programme-delivery', placeId: 'delivery-desk',
        conditions: {
          itemsHeld: ['motive-dossier'], cluesRevealed: ['programme-receipt'],
          stepsDone: ['test-printing-mistake'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'delivery-desk-village-hall' }],
      },
      {
        id: 'trace-repair-parcel', placeId: 'loading-yard',
        conditions: {
          itemsHeld: ['repair-dossier'], cluesRevealed: ['cart-chalk'],
          stepsDone: [
            'test-bakery-priority', 'test-sale-authority', 'test-programme-delivery',
          ],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'loading-yard-parcel-store' }],
      },
      {
        id: 'match-repair-booking', placeId: 'repair-desk',
        conditions: {
          itemsHeld: ['repair-dossier'], cluesRevealed: ['repair-booking'],
          stepsDone: ['trace-repair-parcel'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'repair-desk-witness-court' }],
      },
      {
        id: 'identify-carrier', placeId: 'witness-court',
        conditions: {
          itemsHeld: ['repair-dossier'], cluesRevealed: ['carrier-witness'],
          stepsDone: ['match-repair-booking'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'witness-court-clock-shop' }],
      },
      {
        id: 'prove-safety-hazard', placeId: 'inspection-alcove',
        conditions: {
          itemsHeld: ['repair-dossier'], cluesRevealed: ['split-grip'],
          stepsDone: ['identify-carrier'],
        },
        effects: [{ kind: 'unlock-exit', exitId: 'inspection-alcove-tool-bench' }],
      },
      {
        id: 'recover-bell', placeId: 'caretaker-cupboard',
        conditions: {
          itemsHeld: ['repair-dossier'], cluesRevealed: ['cupboard-docket'],
          stepsDone: ['prove-safety-hazard'],
        },
        effects: [
          { kind: 'give-item', itemId: 'repaired-handbell' },
          { kind: 'unlock-exit', exitId: 'caretaker-cupboard-music-corner' },
        ],
      },
      {
        id: 'ring-handbell', placeId: 'tea-platform',
        conditions: {
          itemsHeld: ['repaired-handbell'],
          stepsDone: ['recover-bell'],
        },
        effects: [],
      },
      {
        id: 'ask-ada-openly', placeId: 'baker-kitchen',
        conditions: {}, effects: [], choiceId: 'ada-suspicion',
      },
      {
        id: 'keep-suspicion-quiet', placeId: 'baker-kitchen',
        conditions: {}, effects: [], choiceId: 'ada-suspicion',
      },
      {
        id: 'hear-kit-account', placeId: 'clock-shop',
        conditions: {
          stepsDone: ['identify-carrier'],
          choicesMade: ['ada-suspicion'],
        },
        effects: [], choiceId: 'kit-account',
      },
      {
        id: 'ask-kit-for-facts', placeId: 'clock-shop',
        conditions: {
          stepsDone: ['identify-carrier'],
          choicesMade: ['ada-suspicion'],
        },
        effects: [], choiceId: 'kit-account',
      },
      {
        id: 'thank-kit-for-safety', placeId: 'clock-shop',
        conditions: { choicesMade: ['ada-suspicion', 'kit-account'] },
        effects: [], choiceId: 'kit-treatment',
      },
      {
        id: 'set-repair-reporting-rule', placeId: 'clock-shop',
        conditions: { choicesMade: ['ada-suspicion', 'kit-account'] },
        effects: [], choiceId: 'kit-treatment',
      },
    ],
    goal: {
      placeId: 'tea-platform',
      conditions: {
        stepsDone: [
          'test-oven-window', 'test-bakery-priority', 'test-sale-proposal',
          'test-sale-authority', 'test-printing-mistake', 'test-programme-delivery',
          'trace-repair-parcel', 'match-repair-booking', 'identify-carrier',
          'prove-safety-hazard', 'recover-bell', 'ring-handbell',
        ],
      },
    },
  },
} as const satisfies ContentPack;

function worldFrom(pack: ContentPack): AdventureWorld {
  return {
    startPlaceId: pack.startPlaceId,
    places: pack.places.map(({ id }) => ({ id })),
    exits: pack.exits,
    items: pack.items.map(({ id, ...item }) =>
      'placeId' in item ? { id, placeId: item.placeId } : { id }),
    clues: pack.clues.map(({ id, ...clue }) =>
      'placeId' in clue ? { id, placeId: clue.placeId } : { id }),
    solution: pack.solution,
  };
}

const shortSettings: AdventureSettings = {
  length: 'short',
  genre: 'cosy-mystery',
  catalogueId: 'bramble-bell-short',
};

const brambleBellShort: FixedAdventure = {
  id: 'bramble-bell-short',
  shareWord: 'bramblebell-short',
  settings: shortSettings,
  pack: brambleBellShortPack,
  world: worldFrom(brambleBellShortPack),
  plot: brambleBellShortPack.plots[0],
  proof: {
    facts: [
      {
        id: 'loud-motives-cleared',
        claim: 'The records rule out the possible reasons for Ada, Oswin and Lottie to take the handbell.',
        sourceStepId: 'test-loud-motives',
      },
      {
        id: 'bell-repair-traced',
        claim: 'The handbell travelled from Bramble Hall to the clock shop.',
        sourceStepId: 'trace-bell-route',
        entityRefs: [{ kind: 'item', id: 'parcel-card' }],
      },
      {
        id: 'safety-motive-proved',
        claim: 'Kit moved and repaired the handbell to prevent its splitting grip from hurting someone.',
        sourceStepId: 'recover-handbell',
        entityRefs: [{ kind: 'clue', id: 'safety-report' }],
      },
      {
        id: 'bell-returned',
        claim: 'You returned the handbell and rang it to start afternoon tea.',
        sourceStepId: 'ring-handbell',
      },
    ],
    consequenceFacts: [
      {
        id: 'short-kit-thanked',
        claim: 'The committee thanks Kit for acting before the danger and asks him to keep the repair records open.',
        sourceStepId: 'thank-kit-for-safety',
        entityRefs: [{ kind: 'character', id: 'kit' }],
      },
      {
        id: 'short-repair-rule',
        claim: 'The committee records a clear repair rule for urgent safety work, while keeping Kit’s careful action on the record.',
        sourceStepId: 'set-repair-reporting-rule',
        entityRefs: [{ kind: 'character', id: 'kit' }],
      },
    ],
    storyPurpose: {
      text: 'Find out who moved the handbell and why, then bring it back safely for afternoon tea.',
      factIds: ['loud-motives-cleared', 'bell-repair-traced', 'safety-motive-proved', 'bell-returned'],
    },
    objective: {
      text: 'Find who moved the handbell and why, check the evidence, bring it back and ring it to start afternoon tea.',
      factIds: ['loud-motives-cleared', 'bell-repair-traced', 'safety-motive-proved', 'bell-returned'],
    },
    ending: linkEndingProof(
      'bell-sounded',
      'Ada needed the handbell on time. Oswin had no authority to sell it, and Lottie had already fixed the programmes. The parcel card and safety report show that Kit moved the handbell to repair its splitting grip. He paid for the work himself so it would be safe to use. You brought it back and rang it to start afternoon tea. Kit gets a round of applause and the only bun that is not overcooked.',
      [
        'loud-motives-cleared', 'bell-repair-traced', 'safety-motive-proved',
        'bell-returned',
      ],
    ),
    endingVariants: [
      linkEndingProof('bell-sounded-with-thanks', [
        {
          prose: 'Ada needed the handbell on time. Oswin had no authority to sell it, and Lottie had already fixed the programmes. The parcel card and safety report show that Kit moved the handbell to repair its splitting grip. He paid for the work himself so it would be safe to use. You brought it back and rang it to start afternoon tea. Kit gets a round of applause and the only bun that is not overcooked.',
          factIds: [
            'loud-motives-cleared', 'bell-repair-traced',
            'safety-motive-proved', 'bell-returned',
          ],
        },
        {
          prose: ' The committee thanks Kit for acting before the danger and asks him to keep the repair records open.',
          factIds: ['short-kit-thanked'],
        },
      ]),
      linkEndingProof('bell-sounded-with-rule', [
        {
          prose: 'Ada needed the handbell on time. Oswin had no authority to sell it, and Lottie had already fixed the programmes. The parcel card and safety report show that Kit moved the handbell to repair its splitting grip. He paid for the work himself so it would be safe to use. You brought it back and rang it to start afternoon tea. Kit gets a round of applause and the only bun that is not overcooked.',
          factIds: [
            'loud-motives-cleared', 'bell-repair-traced',
            'safety-motive-proved', 'bell-returned',
          ],
        },
        {
          prose: ' The committee records a clear repair rule for urgent safety work, while keeping Kit’s careful action on the record.',
          factIds: ['short-repair-rule'],
        },
      ]),
    ],
  },
};

const mediumSettings: AdventureSettings = {
  length: 'medium',
  genre: 'cosy-mystery',
  catalogueId: 'bramble-bell-medium',
};

const brambleBellMedium: FixedAdventure = {
  id: 'bramble-bell-medium',
  shareWord: 'bramblebell-medium',
  settings: mediumSettings,
  pack: brambleBellMediumPack,
  world: worldFrom(brambleBellMediumPack),
  plot: brambleBellMediumPack.plots[0],
  proof: {
    facts: [
      { id: 'ada-cleared', claim: 'Ada wanted the tea to start on time.', sourceStepId: 'clear-ada' },
      { id: 'oswin-cleared', claim: 'Oswin had no authority to move or sell the handbell.', sourceStepId: 'clear-oswin' },
      { id: 'lottie-cleared', claim: 'Lottie fixed and delivered the programme before the handbell vanished.', sourceStepId: 'clear-lottie' },
      { id: 'cart-traced', claim: 'The handbell travelled from the hall to the clock shop.', sourceStepId: 'trace-cart' },
      { id: 'kit-identified', claim: 'Kit carried the handbell to the clock shop.', sourceStepId: 'identify-kit' },
      { id: 'safety-proved', claim: 'Kit repaired a splitting grip to prevent an injury.', sourceStepId: 'prove-safety-reason' },
      { id: 'bell-recovered', claim: 'You recovered the repaired handbell from the cupboard.', sourceStepId: 'open-equipment-cupboard' },
      { id: 'bell-rung', claim: 'You explained the evidence and rang the handbell at afternoon tea.', sourceStepId: 'ring-handbell' },
    ],
    consequenceFacts: [
      {
        id: 'medium-kit-thanked',
        claim: 'The committee thanks Kit for acting before the danger and places the full repair record beside the invitation.',
        sourceStepId: 'thank-kit-for-safety',
        entityRefs: [{ kind: 'character', id: 'kit' }],
      },
      {
        id: 'medium-repair-rule',
        claim: 'The committee records a clear repair rule for urgent safety work and logs Kit’s return route for future use.',
        sourceStepId: 'set-repair-reporting-rule',
        entityRefs: [{ kind: 'character', id: 'kit' }],
      },
    ],
    storyPurpose: {
      text: 'Find out who moved the handbell and why by comparing the possible reasons with separate records.',
      factIds: [
        'ada-cleared', 'oswin-cleared', 'lottie-cleared', 'cart-traced',
        'kit-identified', 'safety-proved', 'bell-recovered', 'bell-rung',
      ],
    },
    objective: {
      text: 'Find who moved the handbell and why, check the three possible reasons, recover it and ring it to start afternoon tea.',
      factIds: [
        'ada-cleared', 'oswin-cleared', 'lottie-cleared', 'cart-traced',
        'kit-identified', 'safety-proved', 'bell-recovered', 'bell-rung',
      ],
    },
    ending: linkEndingProof(
      'bell-evidence-converged',
      'Ada’s records show why a delay would hurt her. Oswin’s rejected proposal blocks a sale, and Lottie’s delivery receipt ends the printing theory. The parcel route and witness identify Kit as the person who carried the handbell. The safety record shows why he moved it: its grip could let the brass head slip loose. You bring it back repaired and ring it to start afternoon tea. Ada gives Kit a proper bun for taking the safety risk seriously.',
      [
        'ada-cleared', 'oswin-cleared', 'lottie-cleared', 'cart-traced',
        'kit-identified', 'safety-proved', 'bell-recovered', 'bell-rung',
      ],
    ),
    endingVariants: [
      linkEndingProof('bell-evidence-converged-with-thanks', [
        {
          prose: 'Ada’s records show why a delay would hurt her. Oswin’s rejected proposal blocks a sale, and Lottie’s delivery receipt ends the printing theory. The parcel route and witness identify Kit as the person who carried the handbell. The safety record shows why he moved it: its grip could let the brass head slip loose. You bring it back repaired and ring it to start afternoon tea. Ada gives Kit a proper bun for taking the safety risk seriously.',
          factIds: [
            'ada-cleared', 'oswin-cleared', 'lottie-cleared', 'cart-traced',
            'kit-identified', 'safety-proved', 'bell-recovered', 'bell-rung',
          ],
        },
        {
          prose: ' The committee thanks Kit for acting before the danger and places the full repair record beside the invitation.',
          factIds: ['medium-kit-thanked'],
        },
      ]),
      linkEndingProof('bell-evidence-converged-with-rule', [
        {
          prose: 'Ada’s records show why a delay would hurt her. Oswin’s rejected proposal blocks a sale, and Lottie’s delivery receipt ends the printing theory. The parcel route and witness identify Kit as the person who carried the handbell. The safety record shows why he moved it: its grip could let the brass head slip loose. You bring it back repaired and ring it to start afternoon tea. Ada gives Kit a proper bun for taking the safety risk seriously.',
          factIds: [
            'ada-cleared', 'oswin-cleared', 'lottie-cleared', 'cart-traced',
            'kit-identified', 'safety-proved', 'bell-recovered', 'bell-rung',
          ],
        },
        {
          prose: ' The committee records a clear repair rule for urgent safety work and logs Kit’s return route for future use.',
          factIds: ['medium-repair-rule'],
        },
      ]),
    ],
  },
};

const longSettings: AdventureSettings = {
  length: 'long',
  genre: 'cosy-mystery',
  catalogueId: 'bramble-bell-long',
};

const brambleBellLong: FixedAdventure = {
  id: 'bramble-bell-long',
  shareWord: 'bramblebell-long',
  settings: longSettings,
  pack: brambleBellLongPack,
  world: worldFrom(brambleBellLongPack),
  plot: brambleBellLongPack.plots[0],
  proof: {
    facts: [
      { id: 'ada-timing-tested', claim: 'Ada’s batch timing makes a delay harmful.', sourceStepId: 'test-oven-window' },
      { id: 'ada-cleared', claim: 'Ada needed the handbell on time for six ordered trays.', sourceStepId: 'test-bakery-priority' },
      { id: 'oswin-motive-confirmed', claim: 'Oswin had a genuine reason to want the handbell sold.', sourceStepId: 'test-sale-proposal' },
      { id: 'oswin-cleared', claim: 'The committee refusal left Oswin unable to remove or sell the handbell.', sourceStepId: 'test-sale-authority' },
      { id: 'lottie-motive-confirmed', claim: 'Lottie had a genuine reason to hide the old date.', sourceStepId: 'test-printing-mistake' },
      { id: 'lottie-cleared', claim: 'Lottie delivered the corrected programme before the handbell vanished.', sourceStepId: 'test-programme-delivery' },
      { id: 'repair-route-proved', claim: 'The handbell parcel travelled from the hall to the repair workshop.', sourceStepId: 'trace-repair-parcel' },
      { id: 'repair-arranged', claim: 'Kit booked and paid for the same-day handbell repair.', sourceStepId: 'match-repair-booking' },
      { id: 'kit-identified', claim: 'Kit carried the handbell parcel to the clock shop.', sourceStepId: 'identify-carrier' },
      { id: 'safety-reason-proved', claim: 'Kit moved the handbell because a split grip could injure someone at tea.', sourceStepId: 'prove-safety-hazard' },
      { id: 'bell-recovered', claim: 'You recovered the repaired handbell.', sourceStepId: 'recover-bell' },
      { id: 'bell-rung', claim: 'You explained the complete evidence and rang the handbell at afternoon tea.', sourceStepId: 'ring-handbell' },
    ],
    consequenceFacts: [
      {
        id: 'long-kit-thanked',
        claim: 'The committee thanks Kit for acting before the danger and keeps the complete route, booking and hazard proof in the hall record.',
        sourceStepId: 'thank-kit-for-safety',
        entityRefs: [{ kind: 'character', id: 'kit' }],
      },
      {
        id: 'long-repair-rule',
        claim: 'The committee records a clear repair rule for urgent safety work, with one form covering reason, authorisation, transport and return.',
        sourceStepId: 'set-repair-reporting-rule',
        entityRefs: [{ kind: 'character', id: 'kit' }],
      },
    ],
    storyPurpose: {
      text: 'Test each possible reason in full, then prove who moved the handbell and why.',
      factIds: [
        'ada-timing-tested', 'ada-cleared', 'oswin-motive-confirmed', 'oswin-cleared',
        'lottie-motive-confirmed', 'lottie-cleared', 'repair-route-proved',
        'repair-arranged', 'kit-identified', 'safety-reason-proved', 'bell-recovered',
        'bell-rung',
      ],
    },
    objective: {
      text: 'Find who moved the handbell and why, test all three possible reasons, recover it and explain the evidence at afternoon tea.',
      factIds: [
        'ada-timing-tested', 'ada-cleared', 'oswin-motive-confirmed', 'oswin-cleared',
        'lottie-motive-confirmed', 'lottie-cleared', 'repair-route-proved',
        'repair-arranged', 'kit-identified', 'safety-reason-proved', 'bell-recovered',
        'bell-rung',
      ],
    },
    ending: linkEndingProof(
      'all-motives-tested',
      'Ada’s timing, Oswin’s accounts and Lottie’s printing each offer a reason at first, then fail when you compare the facts. The parcel route, booking and witness show that Kit carried the handbell. The split grip proves he moved it before afternoon tea to prevent an injury. You bring it back repaired and ring it to start afternoon tea. Kit admits that he hid the repair because he feared debate would leave the handbell unsafe for too long. The committee gives him a biscuit and a short form for future repairs.',
      [
        'ada-timing-tested', 'ada-cleared', 'oswin-motive-confirmed', 'oswin-cleared',
        'lottie-motive-confirmed', 'lottie-cleared', 'repair-route-proved',
        'repair-arranged', 'kit-identified', 'safety-reason-proved', 'bell-recovered',
        'bell-rung',
      ],
    ),
    endingVariants: [
      linkEndingProof('all-motives-tested-with-thanks', [
        {
          prose: 'Ada’s timing, Oswin’s accounts and Lottie’s printing each offer a reason at first, then fail when you compare the facts. The parcel route, booking and witness show that Kit carried the handbell. The split grip proves he moved it before afternoon tea to prevent an injury. You bring it back repaired and ring it to start afternoon tea. Kit admits that he hid the repair because he feared debate would leave the handbell unsafe for too long. The committee gives him a biscuit and a short form for future repairs.',
          factIds: [
            'ada-timing-tested', 'ada-cleared', 'oswin-motive-confirmed',
            'oswin-cleared', 'lottie-motive-confirmed', 'lottie-cleared',
            'repair-route-proved', 'repair-arranged', 'kit-identified',
            'safety-reason-proved', 'bell-recovered', 'bell-rung',
          ],
        },
        {
          prose: ' The committee thanks Kit for acting before the danger and keeps the complete route, booking and hazard proof in the hall record.',
          factIds: ['long-kit-thanked'],
        },
      ]),
      linkEndingProof('all-motives-tested-with-rule', [
        {
          prose: 'Ada’s timing, Oswin’s accounts and Lottie’s printing each offer a reason at first, then fail when you compare the facts. The parcel route, booking and witness show that Kit carried the handbell. The split grip proves he moved it before afternoon tea to prevent an injury. You bring it back repaired and ring it to start afternoon tea. Kit admits that he hid the repair because he feared debate would leave the handbell unsafe for too long. The committee gives him a biscuit and a short form for future repairs.',
          factIds: [
            'ada-timing-tested', 'ada-cleared', 'oswin-motive-confirmed',
            'oswin-cleared', 'lottie-motive-confirmed', 'lottie-cleared',
            'repair-route-proved', 'repair-arranged', 'kit-identified',
            'safety-reason-proved', 'bell-recovered', 'bell-rung',
          ],
        },
        {
          prose: ' The committee records a clear repair rule for urgent safety work, with one form covering reason, authorisation, transport and return.',
          factIds: ['long-repair-rule'],
        },
      ]),
    ],
  },
};

/** Fixed short, medium and long Adventures from the hidden-motive Scenario bundle. */
export const hiddenMotiveAdventures: readonly FixedAdventure[] = [
  brambleBellShort,
  brambleBellMedium,
  brambleBellLong,
];
