import type { AdventureSettings } from '../adventure-settings';
import type { AdventureWorld } from '../adventure-world';
import type { FixedAdventure } from '../fixed-adventures';
import type { ContentPack } from './format';
import { linkEndingProof } from '../adventure-proof';

const brambleBellShortPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-hall',
  places: [
    { id: 'village-hall', name: 'Village hall', description: ['The afternoon tea can start, but the empty handbell stand makes everyone whisper.'] },
    { id: 'baker-kitchen', name: 'Baker kitchen', description: ['Ada turns a tray of buns. One has achieved the colour of an old penny.'] },
    { id: 'treasurer-office', name: 'Treasurer office', description: ['Oswin guards the accounts beside a kettle labelled “not for fundraising”.'] },
    { id: 'print-room', name: 'Print room', description: ['Lottie has crossed out every misplaced apostrophe in sight.'] },
    { id: 'committee-room', name: 'Committee room', description: ['Three suspect files sit under a paperweight shaped like a sleeping duck.'] },
    { id: 'loading-yard', name: 'Loading yard', description: ['A narrow line of wheels ends by a stack of empty repair crates.'] },
    { id: 'clock-shop', name: 'Clock shop', description: ['Kit keeps a clock face open while a wrapped brass object rests behind him.'] },
    { id: 'tea-platform', name: 'Tea platform', description: ['The cups are ready. The tea judge is pretending not to look impatient.'] },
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
      description: ['Ada is the baker, a cheerful person with a deep and practical distrust of damp pastry.'],
      motive: ['A delayed tea would let her replace one badly scorched batch.'],
      conversations: [
        { id: 'delay', label: 'The delay', aliases: ['bell', 'batch'], response: ['A delay would help one bun, but spoil thirty others. I wanted that bell on time more than anyone.'] },
      ],
    },
    {
      id: 'oswin', name: 'Oswin Brill', placeId: 'treasurer-office',
      description: ['Oswin keeps the hall accounts and never misses a chance to mention the roof fund.'],
      motive: ['He once suggested that an antique handbell could help pay for roof repairs.'],
      conversations: [
        { id: 'sale', label: 'The sale', aliases: ['bell', 'roof'], response: ['I made the suggestion. The committee refused it in writing, as they enjoy reminding me.'] },
      ],
    },
    {
      id: 'lottie', name: 'Lottie Scone', placeId: 'print-room',
      description: ['Lottie prints the programmes and keeps emergency apostrophes in a jam jar.'],
      motive: ['A cancelled opening might hide the date printed with two extra zeros.'],
      conversations: [
        { id: 'programme', label: 'The programme', aliases: ['date', 'printing'], response: ['I fixed the date before breakfast. Cancelling the tea would not unprint yesterday.'] },
      ],
    },
    {
      id: 'kit', name: 'Kit Vale', placeId: 'clock-shop',
      description: ['Kit looks after Bramble Hall and its handbell with equal solemnity.'],
      motive: ['He is the only person who knew a fault had appeared in the handbell.'],
      conversations: [
        { id: 'repair', label: 'The repair', aliases: ['handbell', 'bell'], response: ['A repair is not a mystery once you follow the work ticket. The reason is another matter.'] },
      ],
    },
  ],
  items: [
    { id: 'motive-notes', placeId: 'committee-room', name: 'Motive notes', description: ['Three bright cards list the possible reasons for a delay, a sale or a cover-up.'] },
    { id: 'parcel-card', placeId: 'loading-yard', name: 'Parcel card', description: ['A card records one short trip from Bramble Hall with “careful: old bell” in blue pencil.'] },
    { id: 'work-ticket', placeId: 'clock-shop', name: 'Work ticket', description: ['A repair ticket carries Kit’s initials, a cracked-grip note and “safety first” in the margin.'] },
    { id: 'repaired-handbell', name: 'Repaired handbell', description: ['The Bramble Hall handbell, polished and fitted with a sound new wooden grip.'] },
  ],
  clues: [
    { id: 'oven-ledger', placeId: 'committee-room', name: 'Oven ledger', text: ['Ada’s timed trays prove the missing bell would spoil thirty buns rather than save one.'] },
    { id: 'sale-minute', placeId: 'committee-room', name: 'Sale minute', text: ['The committee refused Oswin’s sale proposal before anyone touched the bell.'] },
    { id: 'corrected-programme', placeId: 'committee-room', name: 'Corrected programme', text: ['Lottie’s corrected date was printed and delivered before the bell vanished.'] },
    { id: 'wheel-tracks', placeId: 'loading-yard', name: 'Wheel tracks', text: ['The repair-crate wheels ran from the hall to the clock shop and nowhere near the auction room.'] },
    { id: 'safety-report', placeId: 'clock-shop', name: 'Safety report', text: ['Kit found the bell’s handle splitting beside the hinge and paid for a quiet same-day repair.'] },
  ],
  puzzles: [
    {
      id: 'test-loud-motives', placeId: 'committee-room', family: 'compare-clues',
      prompt: ['Use the motive notes to test Ada’s delay, Oswin’s sale and Lottie’s printing mistake against the records.'],
      completion: ['Ada needed the bell on time, Oswin could not sell it, and Lottie had already corrected the programmes.'],
    },
    {
      id: 'trace-bell-route', placeId: 'loading-yard', family: 'use-item',
      prompt: ['Use the parcel card with the wheel tracks to trace the handbell.'],
      completion: ['The parcel went from Bramble Hall to the clock shop for a same-day repair.'],
    },
    {
      id: 'recover-handbell', placeId: 'clock-shop', family: 'use-item',
      prompt: ['Use the work ticket to explain the repair and recover the handbell.'],
      completion: ['Kit moved the bell because its wooden grip was splitting. He paid for the repair himself to make the tea safe.'],
    },
    {
      id: 'ring-handbell', placeId: 'tea-platform', family: 'use-item',
      prompt: ['Return the repaired handbell to the tea platform and ring it when the proof is ready.'],
      completion: ['You ring the repaired handbell and explain how the evidence cleared every louder motive.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'bramble-bell-short',
      name: 'The Bramble Hall Handbell',
      introduction: ['The Bramble Hall handbell has vanished before afternoon tea. Ada, Oswin and Lottie all have reasons to welcome a delay, while caretaker Kit insists there is a sensible explanation. Compare what each person wanted with what the evidence allows, then restore the bell before the first cup is poured.'],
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
      endingIds: ['bell-sounded'],
    },
  ],
  endings: [
    {
      id: 'bell-sounded',
      conditions: {},
      text: ['Ada needed the bell on time, Oswin could not sell it, and Lottie had already corrected the programmes. The parcel card and safety report prove Kit moved the handbell to repair its splitting grip, paying himself so nobody would be hurt. You returned it and rang the tea open. Kit receives a safe round of applause and the least scorched bun as a reward.'],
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
    { id: 'village-hall', name: 'Village hall', description: ['A handbell-shaped gap waits above the tea rota. Three people are trying not to glance at it.'] },
    { id: 'baker-kitchen', name: 'Baker kitchen', description: ['Ada Purl judges a line of buns with the severity of a magistrate.'] },
    { id: 'pantry-landing', name: 'Pantry landing', description: ['The pantry clock ticks above a row of timed baking trays.'] },
    { id: 'treasurer-office', name: 'Treasurer office', description: ['Oswin has pinned every roof estimate well out of reach of jam.'] },
    { id: 'roof-ledger-room', name: 'Roof ledger room', description: ['Fund columns and rejected proposals fill the narrow room.'] },
    { id: 'print-room', name: 'Print room', description: ['Lottie’s corrected programme hangs above her roller.'] },
    { id: 'delivery-desk', name: 'Delivery desk', description: ['Stamped receipts form a small, orderly city on the desk.'] },
    { id: 'committee-room', name: 'Committee room', description: ['A duck-shaped paperweight holds together three disagreement files.'] },
    { id: 'loading-yard', name: 'Loading yard', description: ['Fresh wheel lines cross the gravel behind the hall.'] },
    { id: 'parcel-store', name: 'Parcel store', description: ['Brown paper, string and one very honest repair label fill the shelves.'] },
    { id: 'clock-shop', name: 'Clock shop', description: ['Every clock seems to accuse Kit of keeping tea waiting.'] },
    { id: 'tool-bench', name: 'Tool bench', description: ['Fine wood splinters and a brass hinge rest beneath a bright task lamp.'] },
    { id: 'caretaker-cupboard', name: 'Caretaker cupboard', description: ['A sturdy padlock guards the repaired hall equipment.'] },
    { id: 'witness-court', name: 'Witness court', description: ['A bench between the hall and clock shop catches the midday gossip.'] },
    { id: 'garden-path', name: 'Garden path', description: ['The path smells of wet leaves and completely unrelated lavender.'] },
    { id: 'tea-platform', name: 'Tea platform', description: ['The judge has raised an empty cup and lowered their expectations.'] },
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
      description: ['Ada folds her arms beside a batch of unevenly browned buns.'],
      motive: ['A late opening could hide her weakest batch from the first judging round.'],
      conversations: [
        { id: 'delay', label: 'Her timing', aliases: ['delay', 'buns'], response: ['A late start saves one dark bun and ruins six proper trays. Do your sums.'] },
      ],
    },
    {
      id: 'oswin', name: 'Oswin Brill', placeId: 'treasurer-office',
      description: ['Oswin is treasurer, roof enthusiast and reluctant owner of twelve matching red pencils.'],
      motive: ['He wants to sell the old bell to fund the leaking roof.'],
      conversations: [
        { id: 'sale', label: 'The bell sale', aliases: ['sale', 'roof'], response: ['My idea was rejected, stamped and put in a room with no enthusiasm.'] },
      ],
    },
    {
      id: 'lottie', name: 'Lottie Scone', placeId: 'print-room',
      description: ['Lottie checks the corrected tea programme twice, then checks the checker.'],
      motive: ['A cancelled opening might conceal an embarrassing date on the programme.'],
      conversations: [
        { id: 'date', label: 'The printed date', aliases: ['programme', 'mistake'], response: ['I corrected the date and delivered every copy before breakfast. I am embarrassed, not temporal.'] },
      ],
    },
    {
      id: 'kit', name: 'Kit Vale', placeId: 'clock-shop',
      description: ['Kit carries a careful expression and one glove with fresh brass dust.'],
      motive: ['Kit knew the bell had become unsafe but hid the same-day repair from the committee.'],
      conversations: [
        { id: 'bell', label: 'The missing bell', aliases: ['repair', 'handover'], response: ['I moved it. The harder question is why I moved it, so follow all the evidence first.'] },
      ],
    },
  ],
  items: [
    { id: 'motive-notes', placeId: 'village-hall', name: 'Motive notes', description: ['Three evidence cards set out Ada’s timing, Oswin’s sale proposal and Lottie’s printing mistake.'] },
    { id: 'repair-file', placeId: 'loading-yard', name: 'Repair file', description: ['One folder gathers the parcel label, witness note, splinter report and cupboard docket.'] },
    { id: 'repaired-handbell', name: 'Repaired handbell', description: ['The old handbell now has a solid grip and no loose brass to surprise anyone.'] },
  ],
  clues: [
    { id: 'oven-window', placeId: 'pantry-landing', name: 'Oven window', text: ['The buns prove Ada needed the tea on time, not delayed.'] },
    { id: 'rejected-sale', placeId: 'roof-ledger-room', name: 'Rejected sale', text: ['The committee minute rejects Oswin’s sale proposal before the bell can leave the hall.'] },
    { id: 'delivery-proof', placeId: 'delivery-desk', name: 'Delivery proof', text: ['The corrected programmes reached the hall before the handbell disappeared.'] },
    { id: 'cart-marks', placeId: 'loading-yard', name: 'Cart marks', text: ['The handcart tracks lead to the clock shop, not to either suspect’s office.'] },
    { id: 'clock-sighting', placeId: 'witness-court', name: 'Clock-shop sighting', text: ['A gardener saw Kit carrying the marked crate into the clock shop at nine.'] },
    { id: 'inspection-mark', placeId: 'tool-bench', name: 'Inspection mark', text: ['Kit marked the cracked grip as a safety risk after a child’s class handled the bell.'] },
    { id: 'cupboard-docket', placeId: 'caretaker-cupboard', name: 'Cupboard docket', text: ['The docket holds the repaired bell until Kit gives the public explanation.'] },
  ],
  puzzles: [
    {
      id: 'clear-ada', placeId: 'pantry-landing', family: 'compare-clues',
      prompt: ['Use the motive notes with the oven window to test Ada’s delay motive.'],
      completion: ['Ada needed the tea on time. A delay would ruin six trays, not rescue one bun.'],
    },
    {
      id: 'clear-oswin', placeId: 'roof-ledger-room', family: 'compare-clues',
      prompt: ['Use the motive notes with the rejected sale to test Oswin’s money motive.'],
      completion: ['Oswin had a reason to want a sale, but no permission to move the bell.'],
    },
    {
      id: 'clear-lottie', placeId: 'delivery-desk', family: 'compare-clues',
      prompt: ['Use the motive notes with the delivery proof to test Lottie’s cover-up motive.'],
      completion: ['Lottie corrected and delivered every programme before the handbell vanished.'],
    },
    {
      id: 'trace-cart', placeId: 'loading-yard', family: 'use-item',
      prompt: ['Use the repair file with the wheel marks to trace where the bell went.'],
      completion: ['The cart took one wrapped bell-sized parcel from the hall towards the clock shop.'],
    },
    {
      id: 'identify-kit', placeId: 'witness-court', family: 'compare-clues',
      prompt: ['Use the repair file with the clock-shop sighting to identify the carrier.'],
      completion: ['The parcel carrier was Kit, and the time matches the repair booking.'],
    },
    {
      id: 'prove-safety-reason', placeId: 'tool-bench', family: 'compare-clues',
      prompt: ['Use the repair file with the inspection mark to prove Kit’s motive.'],
      completion: ['The handbell’s grip was splitting. Kit moved it to prevent a nasty knock during the tea.'],
    },
    {
      id: 'open-equipment-cupboard', placeId: 'caretaker-cupboard', family: 'use-item',
      prompt: ['Use the repair file with the cupboard docket to recover the repaired handbell.'],
      completion: ['The repaired handbell waits in safe wrapping, ready for tea.'],
    },
    {
      id: 'ring-handbell', placeId: 'tea-platform', family: 'use-item',
      prompt: ['Ring the repaired handbell and give the full explanation to the hall.'],
      completion: ['You join the three cleared motives to the repair evidence, then ring the handbell.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'bramble-bell-medium',
      name: 'The Handbell Evidence',
      introduction: ['Three people at Bramble Hall have plausible reasons to want its missing handbell out of sight. Follow Ada’s baking trail, Oswin’s accounts and Lottie’s delivery records before you trace the actual carrier. The evidence must converge before anyone points a finger.'],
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
      endingIds: ['bell-evidence-converged'],
    },
  ],
  endings: [
    {
      id: 'bell-evidence-converged',
      conditions: {},
      text: ['The three loud motives fail on separate evidence, then the repair trail, witness and splinter converge on Kit. He moved the handbell to replace its dangerous grip before a child swung it at tea. You returned the repaired bell and rang it cleanly. Ada gives Kit the respectable bun, which may be why he looks pleased.'],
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
    { id: 'village-hall', name: 'Village hall', description: ['The missing handbell has become the quietest item on the tea agenda.'] },
    { id: 'baker-kitchen', name: 'Baker kitchen', description: ['Ada Purl checks three batches while one disappointing bun sits in disgrace.'] },
    { id: 'cooling-room', name: 'Cooling room', description: ['The trays carry exact cooling times and more crumbs than rules allow.'] },
    { id: 'pantry-landing', name: 'Pantry landing', description: ['Customer orders hang beside the hall’s strict serving clock.'] },
    { id: 'treasurer-office', name: 'Treasurer office', description: ['Oswin has colour-coded every leak in the roof, but not his optimism.'] },
    { id: 'roof-ledger-room', name: 'Roof ledger room', description: ['Old estimates and a rejected bell-sale motion fill the shelves.'] },
    { id: 'accounts-desk', name: 'Accounts desk', description: ['The cash box and the sale authority are in noticeably separate drawers.'] },
    { id: 'print-room', name: 'Print room', description: ['Lottie watches the press as if it might develop a new opinion.'] },
    { id: 'proof-bench', name: 'Proof bench', description: ['A damaged date plate lies beside its corrected replacement.'] },
    { id: 'delivery-desk', name: 'Delivery desk', description: ['Every programme stack carries a signed morning receipt.'] },
    { id: 'committee-room', name: 'Committee room', description: ['The three suspect files are now only papers on a table, not answers.'] },
    { id: 'loading-yard', name: 'Loading yard', description: ['A handcart’s chalk line begins at the hall store and points towards the village.'] },
    { id: 'parcel-store', name: 'Parcel store', description: ['One empty crate still smells of brass polish and brown string.'] },
    { id: 'repair-desk', name: 'Repair desk', description: ['A booking ledger records the same-day handbell repair in Kit’s neat hand.'] },
    { id: 'witness-court', name: 'Witness court', description: ['The village bench has hosted the same witness twice and the same story each time.'] },
    { id: 'clock-shop', name: 'Clock shop', description: ['Kit’s workshop ticks in several keys while he waits for the facts.'] },
    { id: 'inspection-alcove', name: 'Inspection alcove', description: ['A magnifying lamp reveals every split in a sample of old wood.'] },
    { id: 'tool-bench', name: 'Tool bench', description: ['Clamp marks and fresh varnish show that the bell repair was small but careful.'] },
    { id: 'caretaker-cupboard', name: 'Caretaker cupboard', description: ['A repaired-equipment crate sits behind the brooms like a dignified guest.'] },
    { id: 'music-corner', name: 'Music corner', description: ['The spare triangle sounds faintly envious of all this attention.'] },
    { id: 'kitchen-passage', name: 'Kitchen passage', description: ['Steam carries the smell of tea and the promise of no further disasters.'] },
    { id: 'garden-path', name: 'Garden path', description: ['A short path leads back from the workshop side of the hall.'] },
    { id: 'judges-table', name: 'Judges table', description: ['The tea judge has prepared three pencils and one expressive eyebrow.'] },
    { id: 'tea-platform', name: 'Tea platform', description: ['The handbell stand waits beside the first pot of tea.'] },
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
      description: ['Ada has baked for the hall for twenty years and can estimate a delay in scones.'],
      motive: ['A late start could hide one scorched batch before the first judges arrived.'],
      conversations: [
        { id: 'batch', label: 'The dark batch', aliases: ['delay', 'buns'], response: ['One bun went too far. A delay would spoil every tray meant for later tea. The orders prove it.'] },
      ],
    },
    {
      id: 'oswin', name: 'Oswin Brill', placeId: 'treasurer-office',
      description: ['Oswin treats the hall roof like a relative who has repeatedly disappointed him.'],
      motive: ['Selling the handbell could fund a roof repair and make his accounts balance.'],
      conversations: [
        { id: 'authority', label: 'Sale authority', aliases: ['roof', 'sale'], response: ['Wanting money is easy. Getting committee authority is paperwork, and mine was refused.'] },
      ],
    },
    {
      id: 'lottie', name: 'Lottie Scone', placeId: 'print-room',
      description: ['Lottie can spot a bad apostrophe across a room and a missing programme before lunch.'],
      motive: ['A cancelled tea would hide an embarrassing old date on the printed programme.'],
      conversations: [
        { id: 'delivery', label: 'The corrected date', aliases: ['programme', 'printing'], response: ['The bad plate is here, but the corrected copies left hours before the bell did.'] },
      ],
    },
    {
      id: 'kit', name: 'Kit Vale', placeId: 'clock-shop',
      description: ['Kit values a safe hinge above an easy question and has polished brass on one sleeve.'],
      motive: ['Kit moved the bell after finding a dangerous split but never told the committee.'],
      conversations: [
        { id: 'safety', label: 'The hidden repair', aliases: ['bell', 'repair'], response: ['I will explain, but first prove who moved it and why the repair could not wait.'] },
      ],
    },
  ],
  items: [
    { id: 'motive-dossier', placeId: 'village-hall', name: 'Motive dossier', description: ['A folder compares the three loud motives with evidence from across the hall.'] },
    { id: 'repair-dossier', placeId: 'loading-yard', name: 'Repair dossier', description: ['A second folder joins the handcart, booking, sighting and safety evidence.'] },
    { id: 'repaired-handbell', name: 'Repaired handbell', description: ['The Bramble Hall handbell is ready, safe and faintly smug about the attention.'] },
  ],
  clues: [
    { id: 'batch-times', placeId: 'cooling-room', name: 'Batch times', text: ['Only an on-time start can keep all of Ada’s tea trays within the safe serving window.'] },
    { id: 'customer-orders', placeId: 'pantry-landing', name: 'Customer orders', text: ['The orders confirm a delay would strand six trays, not merely one dark bun.'] },
    { id: 'roof-proposal', placeId: 'roof-ledger-room', name: 'Roof proposal', text: ['Oswin suggested a sale, so his motive is real even though he denies taking the bell.'] },
    { id: 'sale-refusal', placeId: 'accounts-desk', name: 'Sale refusal', text: ['The signed committee refusal withheld the key, receipt and authority Oswin would need.'] },
    { id: 'damaged-date-plate', placeId: 'proof-bench', name: 'Damaged date plate', text: ['Lottie did print an embarrassing old date and had a reason to fear the programme opening.'] },
    { id: 'programme-receipt', placeId: 'delivery-desk', name: 'Programme receipt', text: ['Corrected programmes arrived before the bell vanished, so hiding it could no longer fix the typo.'] },
    { id: 'cart-chalk', placeId: 'loading-yard', name: 'Cart chalk', text: ['A chalk line and parcel height match the missing handbell’s crate.'] },
    { id: 'repair-booking', placeId: 'repair-desk', name: 'Repair booking', text: ['Kit booked a same-day wooden-handle repair and paid the invoice with his own funds.'] },
    { id: 'carrier-witness', placeId: 'witness-court', name: 'Carrier witness', text: ['A gardener watched Kit push the marked parcel from the hall to the clock shop.'] },
    { id: 'split-grip', placeId: 'inspection-alcove', name: 'Split grip', text: ['A deep split beside the brass hinge could let the bell head fly loose when swung.'] },
    { id: 'cupboard-docket', placeId: 'caretaker-cupboard', name: 'Cupboard docket', text: ['The repaired handbell is stored here for Kit’s promised public explanation.'] },
  ],
  puzzles: [
    {
      id: 'test-oven-window', placeId: 'cooling-room', family: 'compare-clues',
      prompt: ['Use the motive dossier with the batch times to test Ada’s delay.'],
      completion: ['Ada’s timing makes a delay harmful to most batches.'],
    },
    {
      id: 'test-bakery-priority', placeId: 'pantry-landing', family: 'compare-clues',
      prompt: ['Use the motive dossier with the customer orders to decide whether Ada would take the bell.'],
      completion: ['Ada needed the bell on time to save six ordered trays, so the dark bun motive does not fit the action.'],
    },
    {
      id: 'test-sale-proposal', placeId: 'roof-ledger-room', family: 'compare-clues',
      prompt: ['Use the motive dossier with the roof proposal to establish Oswin’s possible motive.'],
      completion: ['Oswin really did want to sell the handbell, so this theory cannot be dismissed by opinion.'],
    },
    {
      id: 'test-sale-authority', placeId: 'accounts-desk', family: 'compare-clues',
      prompt: ['Use the motive dossier with the sale refusal to test whether Oswin could carry out the sale.'],
      completion: ['The refused sale left Oswin without the key, receipt or authority, so motive alone does not identify him.'],
    },
    {
      id: 'test-printing-mistake', placeId: 'proof-bench', family: 'compare-clues',
      prompt: ['Use the motive dossier with the damaged date plate to test Lottie’s embarrassment.'],
      completion: ['Lottie had a real reason to fear the old date, so she cannot be cleared by charm.'],
    },
    {
      id: 'test-programme-delivery', placeId: 'delivery-desk', family: 'compare-clues',
      prompt: ['Use the motive dossier with the programme receipt to check Lottie’s timing.'],
      completion: ['Lottie corrected and delivered the programmes before the bell vanished, so stealing it could not undo the mistake.'],
    },
    {
      id: 'trace-repair-parcel', placeId: 'loading-yard', family: 'use-item',
      prompt: ['Use the repair dossier with the cart chalk to trace the missing bell-sized parcel.'],
      completion: ['The parcel travelled from the hall’s loading yard to the repair desk.'],
    },
    {
      id: 'match-repair-booking', placeId: 'repair-desk', family: 'use-item',
      prompt: ['Use the repair dossier with the repair booking to establish who arranged the work.'],
      completion: ['Kit booked and paid for the handbell repair himself.'],
    },
    {
      id: 'identify-carrier', placeId: 'witness-court', family: 'compare-clues',
      prompt: ['Use the repair dossier with the carrier witness to establish who moved the parcel.'],
      completion: ['Kit carried the marked parcel along the witnessed route to the clock shop.'],
    },
    {
      id: 'prove-safety-hazard', placeId: 'inspection-alcove', family: 'compare-clues',
      prompt: ['Use the repair dossier with the split grip to prove why Kit acted.'],
      completion: ['The split could send the bell head loose. Kit hid the repair from the committee to remove the danger before tea.'],
    },
    {
      id: 'recover-bell', placeId: 'caretaker-cupboard', family: 'use-item',
      prompt: ['Use the repair dossier with the cupboard docket to recover the handbell.'],
      completion: ['You recover the safely repaired handbell and the final explanation is ready.'],
    },
    {
      id: 'ring-handbell', placeId: 'tea-platform', family: 'use-item',
      prompt: ['Ring the repaired handbell and present the complete proof to the hall.'],
      completion: ['You place every cleared motive, the booking, witness, repair hazard and recovery in order, then ring the bell.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'bramble-bell-long',
      name: 'The Handbell and the Loud Motives',
      introduction: ['Bramble Hall’s handbell has vanished on the morning of its busiest tea. Ada, Oswin and Lottie each have a real motive, so suspicion is cheap and proof matters. Work through their timing, authority and delivery trails, then combine the surviving evidence to find who moved the bell, why they did it and how to restore the afternoon safely.'],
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
      endingIds: ['all-motives-tested'],
    },
  ],
  endings: [
    {
      id: 'all-motives-tested',
      conditions: {},
      text: ['Ada’s timing, Oswin’s accounts and Lottie’s printing each survive the first suspicion and then clear it. The parcel, booking and witness prove Kit carried the bell; the split grip proves he moved it to prevent an injury. You return it and ring the tea open. Kit admits hiding the repair from the committee because he feared they would debate until the handle fell off. They give him a biscuit and a modest form to fill in.'],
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
  seed: 0,
  length: 'short',
  genre: 'cosy-mystery',
  catalogueId: 'bramble-bell-short',
};

const brambleBellShort: FixedAdventure = {
  id: 'bramble-bell-short',
  shareWord: 'bramblebellshort',
  settings: shortSettings,
  pack: brambleBellShortPack,
  world: worldFrom(brambleBellShortPack),
  plot: brambleBellShortPack.plots[0],
  proof: {
    facts: [
      {
        id: 'loud-motives-cleared',
        claim: 'The evidence clears Ada, Oswin and Lottie of taking the bell.',
        sourceStepId: 'test-loud-motives',
      },
      {
        id: 'bell-repair-traced',
        claim: 'Kit sent the bell from the hall to the clock shop.',
        sourceStepId: 'trace-bell-route',
        entityRefs: [{ kind: 'item', id: 'parcel-card' }],
      },
      {
        id: 'safety-motive-proved',
        claim: 'Kit moved and repaired the bell to prevent its splitting grip from hurting someone.',
        sourceStepId: 'recover-handbell',
        entityRefs: [{ kind: 'clue', id: 'safety-report' }],
      },
      {
        id: 'bell-returned',
        claim: 'The player returned the handbell and rang the tea open.',
        sourceStepId: 'ring-handbell',
      },
    ],
    storyPurpose: {
      text: 'Test each hidden motive, explain the handbell’s disappearance and safely restart the tea.',
      factIds: ['loud-motives-cleared', 'bell-repair-traced', 'safety-motive-proved', 'bell-returned'],
    },
    objective: {
      text: 'Test the loud motives, trace the missing handbell, prove why Kit moved it and ring it at the tea.',
      factIds: ['loud-motives-cleared', 'bell-repair-traced', 'safety-motive-proved', 'bell-returned'],
    },
    ending: linkEndingProof(
      'bell-sounded',
      'Ada needed the bell on time, Oswin could not sell it, and Lottie had already corrected the programmes. The parcel card and safety report prove Kit moved the handbell to repair its splitting grip, paying himself so nobody would be hurt. You returned it and rang the tea open. Kit receives a safe round of applause and the least scorched bun as a reward.',
      [
        'loud-motives-cleared', 'bell-repair-traced', 'safety-motive-proved',
        'bell-returned',
      ],
    ),
  },
};

const mediumSettings: AdventureSettings = {
  seed: 0,
  length: 'medium',
  genre: 'cosy-mystery',
  catalogueId: 'bramble-bell-medium',
};

const brambleBellMedium: FixedAdventure = {
  id: 'bramble-bell-medium',
  shareWord: 'bramblebellmedium',
  settings: mediumSettings,
  pack: brambleBellMediumPack,
  world: worldFrom(brambleBellMediumPack),
  plot: brambleBellMediumPack.plots[0],
  proof: {
    facts: [
      { id: 'ada-cleared', claim: 'Ada wanted the tea to start on time.', sourceStepId: 'clear-ada' },
      { id: 'oswin-cleared', claim: 'Oswin had no authority to move or sell the bell.', sourceStepId: 'clear-oswin' },
      { id: 'lottie-cleared', claim: 'Lottie fixed and delivered the programme before the bell vanished.', sourceStepId: 'clear-lottie' },
      { id: 'cart-traced', claim: 'The bell travelled from the hall to the clock shop.', sourceStepId: 'trace-cart' },
      { id: 'kit-identified', claim: 'Kit carried the handbell to the clock shop.', sourceStepId: 'identify-kit' },
      { id: 'safety-proved', claim: 'Kit repaired a splitting grip to prevent an injury.', sourceStepId: 'prove-safety-reason' },
      { id: 'bell-recovered', claim: 'The player recovered the repaired handbell from the cupboard.', sourceStepId: 'open-equipment-cupboard' },
      { id: 'bell-rung', claim: 'The player explained the evidence and rang the bell at the tea.', sourceStepId: 'ring-handbell' },
    ],
    storyPurpose: {
      text: 'Test three plausible motives and converge their evidence on the real reason the handbell moved.',
      factIds: [
        'ada-cleared', 'oswin-cleared', 'lottie-cleared', 'cart-traced',
        'kit-identified', 'safety-proved', 'bell-recovered', 'bell-rung',
      ],
    },
    objective: {
      text: 'Test each motive, follow the bell to Kit’s repair, recover it and explain the proof at the tea.',
      factIds: [
        'ada-cleared', 'oswin-cleared', 'lottie-cleared', 'cart-traced',
        'kit-identified', 'safety-proved', 'bell-recovered', 'bell-rung',
      ],
    },
    ending: linkEndingProof(
      'bell-evidence-converged',
      'The three loud motives fail on separate evidence, then the repair trail, witness and splinter converge on Kit. He moved the handbell to replace its dangerous grip before a child swung it at tea. You returned the repaired bell and rang it cleanly. Ada gives Kit the respectable bun, which may be why he looks pleased.',
      [
        'ada-cleared', 'oswin-cleared', 'lottie-cleared', 'cart-traced',
        'kit-identified', 'safety-proved', 'bell-recovered', 'bell-rung',
      ],
    ),
  },
};

const longSettings: AdventureSettings = {
  seed: 0,
  length: 'long',
  genre: 'cosy-mystery',
  catalogueId: 'bramble-bell-long',
};

const brambleBellLong: FixedAdventure = {
  id: 'bramble-bell-long',
  shareWord: 'bramblebelllong',
  settings: longSettings,
  pack: brambleBellLongPack,
  world: worldFrom(brambleBellLongPack),
  plot: brambleBellLongPack.plots[0],
  proof: {
    facts: [
      { id: 'ada-timing-tested', claim: 'Ada’s batch timing makes a delay harmful.', sourceStepId: 'test-oven-window' },
      { id: 'ada-cleared', claim: 'Ada needed the bell on time for six ordered trays.', sourceStepId: 'test-bakery-priority' },
      { id: 'oswin-motive-confirmed', claim: 'Oswin had a genuine reason to want the bell sold.', sourceStepId: 'test-sale-proposal' },
      { id: 'oswin-cleared', claim: 'The committee refusal left Oswin unable to remove or sell the bell.', sourceStepId: 'test-sale-authority' },
      { id: 'lottie-motive-confirmed', claim: 'Lottie had a genuine reason to hide the old date.', sourceStepId: 'test-printing-mistake' },
      { id: 'lottie-cleared', claim: 'Lottie delivered the corrected programme before the bell vanished.', sourceStepId: 'test-programme-delivery' },
      { id: 'repair-route-proved', claim: 'The handbell parcel travelled from the hall to the repair desk.', sourceStepId: 'trace-repair-parcel' },
      { id: 'repair-arranged', claim: 'Kit booked and paid for the same-day handbell repair.', sourceStepId: 'match-repair-booking' },
      { id: 'kit-identified', claim: 'Kit carried the handbell parcel to the clock shop.', sourceStepId: 'identify-carrier' },
      { id: 'safety-reason-proved', claim: 'Kit moved the bell because a split grip could injure someone at tea.', sourceStepId: 'prove-safety-hazard' },
      { id: 'bell-recovered', claim: 'The player recovered the repaired handbell.', sourceStepId: 'recover-bell' },
      { id: 'bell-rung', claim: 'The player presented the complete proof and rang the bell at tea.', sourceStepId: 'ring-handbell' },
    ],
    storyPurpose: {
      text: 'Test three genuine motives in full, then prove who moved the bell and why.',
      factIds: [
        'ada-timing-tested', 'ada-cleared', 'oswin-motive-confirmed', 'oswin-cleared',
        'lottie-motive-confirmed', 'lottie-cleared', 'repair-route-proved',
        'repair-arranged', 'kit-identified', 'safety-reason-proved', 'bell-recovered',
        'bell-rung',
      ],
    },
    objective: {
      text: 'Test all three motives, converge the repair evidence on Kit, recover the bell and present the safe ending at tea.',
      factIds: [
        'ada-timing-tested', 'ada-cleared', 'oswin-motive-confirmed', 'oswin-cleared',
        'lottie-motive-confirmed', 'lottie-cleared', 'repair-route-proved',
        'repair-arranged', 'kit-identified', 'safety-reason-proved', 'bell-recovered',
        'bell-rung',
      ],
    },
    ending: linkEndingProof(
      'all-motives-tested',
      'Ada’s timing, Oswin’s accounts and Lottie’s printing each survive the first suspicion and then clear it. The parcel, booking and witness prove Kit carried the bell; the split grip proves he moved it to prevent an injury. You return it and ring the tea open. Kit admits hiding the repair from the committee because he feared they would debate until the handle fell off. They give him a biscuit and a modest form to fill in.',
      [
        'ada-timing-tested', 'ada-cleared', 'oswin-motive-confirmed', 'oswin-cleared',
        'lottie-motive-confirmed', 'lottie-cleared', 'repair-route-proved',
        'repair-arranged', 'kit-identified', 'safety-reason-proved', 'bell-recovered',
        'bell-rung',
      ],
    ),
  },
};

/** Fixed short, medium and long Adventures from the hidden-motive Scenario bundle. */
export const hiddenMotiveAdventures: readonly FixedAdventure[] = [
  brambleBellShort,
  brambleBellMedium,
  brambleBellLong,
];
