import type { AdventureLength } from './adventure-settings';
import type { AdventureWorld } from './adventure-world';
import type { ContentCharacter, ContentClue, ContentItem, ContentPlace, PuzzleFamily } from './content/format';
import type { FixedAdventure, FixedAdventureId } from './fixed-adventures';
import { linkEndingProof } from './adventure-proof';

interface StepSpec {
  readonly id: string;
  readonly placeId: string;
  readonly family: PuzzleFamily;
  readonly prompt: string;
  readonly completion: string;
  readonly itemIds: readonly string[];
  readonly clueIds?: readonly string[];
  readonly gives?: readonly string[];
  readonly factId: string;
  readonly fact: string;
  readonly entityRefs?: FixedAdventure['proof']['facts'][number]['entityRefs'];
}

interface RunSpec {
  readonly id: FixedAdventureId;
  readonly length: AdventureLength;
  readonly shareWord: string;
  readonly name: string;
  readonly introduction: string;
  readonly objective: string;
  readonly ending: string;
  readonly endingProof: string;
  readonly places: readonly ContentPlace[];
  readonly characters: readonly ContentCharacter[];
  readonly items: readonly ContentItem[];
  readonly clues: readonly ContentClue[];
  readonly steps: readonly StepSpec[];
}

const shortRun: RunSpec = {
  id: 'disrupted-event-short',
  length: 'short',
  shareWord: 'disruptedevent-short',
  name: 'The Jam-and-Jingles Festival',
  introduction: [
    'The Jam-and-Jingles festival should be starting with music and cake judging, but the bandstand canopy will not open. Etta needs to know why the crank is missing so the event can begin without blaming the wrong person.',
  ].join(' '),
  objective: 'Find out why the bandstand crank is missing, recover it and use it to start the festival.',
  ending: [
    'Pip used the brass crank to rescue a cake trolley after its caster snapped. You proved the reason for the delay, recovered the crank and fitted it back into the bandstand. The band starts to play, the cakes are safe and the festival can begin.',
  ].join(' '),
  endingProof: 'Pip used the brass crank to rescue a cake trolley after its caster snapped. You proved the reason for the delay, recovered the crank and fitted it back into the bandstand. The band starts to play, the cakes are safe and the festival can begin.',
  places: [
    { id: 'fete-gate', name: 'Festival gate', description: ['Etta Mallow waits beside the closed program board, watching the silent Bandstand.'] },
    {
      id: 'bandstand',
      name: 'Bandstand',
      description: ['The canopy is closed above an empty brass-crank socket. A Jammy repair note has been left below it.'],
      details: [{
        id: 'bandstand-canopy',
        name: 'Closed bandstand canopy',
        aliases: ['canopy', 'bandstand canopy'],
        description: 'The canopy is closed above an empty brass-crank socket, with a jam-marked note below it.',
      }],
    },
    {
      id: 'bakehouse',
      name: 'Bakehouse',
      description: ['Pip Alder is icing buns. His flour print matches the mark on the note you found.'],
      details: [{
        id: 'cake-tray',
        name: 'Tray of apricot buns',
        aliases: ['cake tray', 'tray', 'apricot buns'],
        description: 'Pip keeps arranging and rearranging a tray of apricot buns while he ices the batch.',
      }],
    },
    { id: 'orchard-lane', name: 'Orchard lane', description: ['Jam-marked wheel tracks curve towards the community garden.'] },
    { id: 'repair-bench', name: 'Repair bench', description: ['A snapped caster and a small pile of washers sit on the same tea towel.'] },
    { id: 'prop-shed', name: 'Festival equipment shed', description: ['Painted flags are labelled in order, except for one box marked CRISIS.'] },
    { id: 'tea-tent', name: 'Tea tent', description: ['Nell Moss guards the prize cakes while the repaired route keeps the trolley still.'] },
    { id: 'fete-field', name: 'Festival field', description: ['The crowd waits by the bandstand rail, ready to cheer at almost anything.'] },
  ],
  characters: [
    {
      id: 'etta',
      name: 'Etta Mallow',
      aliases: ['organiser'],
      placeId: 'fete-gate',
      description: ['Etta organises the festival with a whistle, three pencils and no patience for confusion.'],
      motive: ['She wants the event to start without blaming the wrong helper.'],
      conversations: [
        { id: 'delay', label: 'The delay', aliases: ['crank', 'festival'], response: ['The canopy cannot open without its crank. Look beside the empty socket at the Bandstand, then ask Pip Alder at the Bakehouse what happened.'] },
      ],
    },
    {
      id: 'pip',
      name: 'Pip Alder',
      aliases: ['baker'],
      placeId: 'bakehouse',
      description: ['Pip keeps arranging and rearranging a tray of apricot buns.'],
      motive: ['He took the crank in a hurry to rescue the prize cakes and wants a chance to explain.'],
      conversations: [
        { id: 'trolley', label: 'The cake trolley', aliases: ['crank', 'cakes'], response: ['A wheel broke in Orchard lane. I used the bandstand crank to steady the cake trolley, then left it in the crisis box. Follow the jam-marked tracks from the lane.'] },
      ],
    },
    {
      id: 'nell',
      name: 'Nell Moss',
      placeId: 'tea-tent',
      description: ['Nell guards the prize cakes with a wooden spoon.'],
      motive: ['She wants the cakes delivered safely and the crowd distracted by music.'],
      conversations: [
        { id: 'cakes', label: 'The prize cakes', aliases: ['trolley', 'crank'], response: ['The cakes arrived safely because Pip Alder braced the trolley in the lane. Follow the jam-marked tracks from there and check what broke.'] },
      ],
    },
  ],
  items: [
    { id: 'jammy-note', placeId: 'bandstand', name: 'Jammy repair note', description: ['The note says, “Trolley first. Return the bandstand crank after judging supplies are safe.” A flour thumb covers the signature.'], reading: ['“Trolley first. Return the bandstand crank after judging supplies are safe.” A flour thumb covers the signature.'] },
    { id: 'broken-caster', name: 'Broken caster', description: ['The wheel from the cake trolley has snapped cleanly through its mount.'] },
    { id: 'prop-chit', name: 'Equipment-shed chit', description: ['Pip signed this chit when he left the borrowed crank in the crisis box.'], reading: ['Equipment-shed chit: borrowed crank left in the crisis box. Signed by Pip.'] },
    { id: 'brass-crank', name: 'Brass turning handle', description: ['The polished handle fits the bandstand canopy and smells faintly of raspberry jam.'] },
  ],
  clues: [
    { id: 'flour-sample', placeId: 'bakehouse', name: 'Flour print match', text: ['Recorded evidence: The flour print on the note matches the print Pip left while icing the apricot buns.'] },
    { id: 'wheel-rut', placeId: 'orchard-lane', name: 'Trolley wheel marks', text: ['Recorded evidence: The wheel failed beside the rise to the bakehouse, not beside the bandstand.'] },
    { id: 'safe-cakes', placeId: 'tea-tent', name: 'Cake arrival record', text: ['Recorded evidence: Nell confirms that the prize cakes arrived whole because the trolley was braced before the final bend.'] },
  ],
  steps: [
    {
      id: 'identify-rescuer', placeId: 'bakehouse', family: 'compare-clues',
      prompt: 'Use the Jammy repair note at the Bakehouse to establish whose print was left behind.',
      completion: 'The flour prints match Pip’s. You now know he moved the crank, but you still need to learn why.',
      itemIds: ['jammy-note'], clueIds: ['flour-sample'], gives: ['broken-caster'], factId: 'pip-moved-crank',
      fact: 'Pip moved the bandstand crank.',
    },
    {
      id: 'prove-trolley-emergency', placeId: 'repair-bench', family: 'compare-clues',
      prompt: 'Use the Broken caster at the Repair bench to prove why the trolley stopped.',
      completion: 'The snapped caster and wheel marks show that Pip used the crank to keep the cake trolley upright. The disappearance has a clear, urgent cause.',
      itemIds: ['broken-caster'], clueIds: ['wheel-rut'], gives: ['prop-chit'], factId: 'cake-trolley-rescue',
      fact: 'Pip used the crank to rescue a cake trolley after its caster broke.',
    },
    {
      id: 'recover-crank', placeId: 'prop-shed', family: 'read-clue',
      prompt: 'Use the Equipment-shed chit here to find the missing crank.',
      completion: 'The crisis box contains the crank. It is clean, intact and ready to go back to the bandstand.',
      itemIds: ['prop-chit'], gives: ['brass-crank'], factId: 'crank-recovered',
      fact: 'You recovered the borrowed brass crank from the equipment shed.',
    },
    {
      id: 'restore-bandstand', placeId: 'fete-field', family: 'use-item',
      prompt: 'Use the Brass turning handle here to fit the missing crank and raise the canopy.',
      completion: 'You fit the crank and raise the canopy. The band starts to play, the cakes are safe and the festival can begin.',
      itemIds: ['brass-crank'], clueIds: ['safe-cakes'], factId: 'event-restored',
      fact: 'You refitted the crank and restored the bandstand so the festival could begin.',
    },
  ],
};

const mediumRun: RunSpec = {
  id: 'disrupted-event-medium',
  length: 'medium',
  shareWord: 'disruptedevent-medium',
  name: 'The Missing Festival Crank',
  introduction: [
    'The Jam-and-Jingles festival cannot start: the bandstand canopy is closed and three raffle crates are missing from the judging area. Etta needs a clear account of what went wrong so the helpers can finish setting up.',
  ].join(' '),
  objective: 'Find out what disrupted the set-up, repair the cake trolley, return the bandstand crank and restart the festival.',
  ending: [
    'Pip moved the crank to rescue a cake trolley after three raffle crates overloaded it and a short caster pin failed. You proved the order of events, repaired the trolley, recovered and tested the crank, then rang the start bell. The band and judges can now open together.',
  ].join(' '),
  endingProof: 'Pip moved the crank to rescue a cake trolley after three raffle crates overloaded it and a short caster pin failed. You proved the order of events, repaired the trolley, recovered and tested the crank, then rang the start bell. The band and judges can now open together.',
  places: [
    { id: 'fete-gate', name: 'Festival gate', description: ['A queue waits under the closed program board while Etta Mallow checks the delayed start list.'] },
    { id: 'bandstand', name: 'Bandstand', description: ['The canopy is closed and the brass crank socket is empty.'] },
    { id: 'bakehouse', name: 'Bakehouse', description: ['Pip waits beside three buns while the icing turns into an accidental pattern.'] },
    { id: 'flour-store', name: 'Flour store', description: ['A delivery book records each crate sent to the festival.'] },
    { id: 'orchard-lane', name: 'Orchard lane', description: ['Jammy wheel marks end at a sharp bend.'] },
    { id: 'repair-bench', name: 'Repair bench', description: ['The cake trolley waits on a jack made from two sturdy cookbooks.'] },
    { id: 'printery', name: 'Print room', description: ['A stack of labels has “raffle” printed upside down and “jam” right side up.'] },
    { id: 'clock-kiosk', name: 'Clock kiosk', description: ['The public clock has a repair card showing when the trolley failed and the tool was borrowed.'] },
    { id: 'committee-hut', name: 'Event committee hut', description: ['The tool register and opening times sit together, ready to check when the crank was moved.'] },
    { id: 'bicycle-shed', name: 'Bicycle shed', description: ['Hettie is matching spare nuts to labelled jars by colour.'] },
    { id: 'tea-tent', name: 'Tea tent', description: ['Nell checks the cakes while a stray drop of tea chases a spoon.'] },
    { id: 'prop-shed', name: 'Festival equipment shed', description: ['Every box has two labels: one useful and one supplied by the committee.'] },
    { id: 'field-kitchen', name: 'Field kitchen', description: ['The repaired trolley waits beside its safety test record and the cakes.'] },
    { id: 'music-room', name: 'Music room', description: ['The band waits with its instruments ready and the opening bell close by.'] },
    { id: 'allotment', name: 'Community garden', description: ['A wheelbarrow stands beside the fence, full of washed raffle crates.'] },
    { id: 'fete-field', name: 'Festival field', description: ['The waiting crowd has started humming to fill the silence.'] },
  ],
  characters: [
    {
      id: 'etta', name: 'Etta Mallow', placeId: 'fete-gate',
      description: ['Etta holds the event timetable with two bulldog clips.'],
      motive: ['She wants a single explanation that makes the repairs defensible to the committee.'],
      conversations: [
        { id: 'set-up', label: 'The interrupted set-up', aliases: ['crank', 'crates'], response: ['Start at the Bandstand and look beside the empty socket. Take what you find to the Bakehouse, then follow the crate delivery records.'] },
      ],
    },
    {
      id: 'pip', name: 'Pip Alder', placeId: 'bakehouse',
      description: ['Pip is covered in enough flour to make denial impossible.'],
      motive: ['He borrowed the crank to save the cakes and is afraid the committee will call it theft.'],
      conversations: [
        { id: 'crank', label: 'The missing crank', aliases: ['trolley'], response: ['I moved the crank when a wheel failed. Go to the Repair bench and prove what broke, then follow the delivery records to find the extra load.'] },
      ],
    },
    {
      id: 'hettie', name: 'Hettie Wheel', placeId: 'bicycle-shed',
      description: ['Hettie repairs bicycles and refuses to let a wheel decide the day.'],
      motive: ['She wants the trolley fixed correctly before the crank returns to the bandstand.'],
      conversations: [
        { id: 'repair', label: 'The trolley repair', aliases: ['axle', 'wheel'], response: ['Bring me the Spare axle after you have proved why the pin failed. I will fit it, then Nell Moss can run the Trolley safety test with its normal load.'] },
      ],
    },
    {
      id: 'nell', name: 'Nell Moss', placeId: 'tea-tent',
      description: ['Nell can carry four teapots and still point at a timetable.'],
      motive: ['She needs the trolley, band and judging line ready without another dropped sponge.'],
      conversations: [
        { id: 'safe-cakes', label: 'Keeping the cakes safe', aliases: ['trolley', 'repair'], response: ['Do not move the cakes until Hettie Wheel has fitted the Spare axle. The safety record will confirm that the trolley is ready before the Bandstand opens.'] },
      ],
    },
  ],
  items: [
    { id: 'flour-token', placeId: 'bandstand', name: 'Flour-covered token', description: ['A round baker’s token was pressed into the jam beside the crank socket.'] },
    { id: 'caster-pin', name: 'Short caster pin', description: ['An undersized pin fell from the trolley wheel just before the bend.'] },
    { id: 'delivery-slip', name: 'Raffle delivery slip', description: ['The slip shows three wooden crates were loaded onto the cake trolley.'], reading: ['Raffle delivery: three wooden crates loaded onto the cake trolley.'] },
    { id: 'lock-register', name: 'Lock register', description: ['The register records the equipment-shed lock opening during Pip’s rescue.'], reading: ['Lock register: equipment shed opened during Pip’s rescue.'] },
    { id: 'spare-axle', name: 'Spare axle', description: ['A sound axle in the right length, with a slightly judgemental shine.'] },
    { id: 'prop-chit', name: 'Equipment storage chit', description: ['Pip’s signed chit points to the box where the crank is stored.'], reading: ['Equipment storage: the crank is in the box. Signed by Pip.'] },
    { id: 'brass-crank', name: 'Brass turning handle', description: ['The cleaned handle is the missing bandstand crank, ready to return.'] },
    { id: 'start-bell', name: 'Start bell', description: ['The event bell has to be returned after the bandstand is made safe.'] },
  ],
  clues: [
    { id: 'baker-mark', placeId: 'bakehouse', name: 'Baker’s mark', text: ['Recorded evidence: The token matches one of Pip’s numbered bakehouse tokens.'] },
    { id: 'wheel-gouge', placeId: 'repair-bench', name: 'Caster damage record', text: ['Recorded evidence: The short pin twisted free because the caster carried more than its marked load.'] },
    { id: 'clock-card', placeId: 'clock-kiosk', name: 'Event timing record', text: ['Recorded evidence: The repair card fixes the time and shows that the trolley failed before Pip moved the crank.'] },
    { id: 'committee-count', placeId: 'printery', name: 'Crate delivery record', text: ['Recorded evidence: The three raffle crates on the delivery sheet match the extra load placed on the cake trolley.'] },
    { id: 'safe-test', placeId: 'field-kitchen', name: 'Trolley safety test', text: ['Recorded evidence: The repaired trolley rolls in a straight line with Nell’s cake tin aboard.'] },
  ],
  steps: [
    {
      id: 'identify-borrower', placeId: 'bakehouse', family: 'compare-clues',
      prompt: 'Use the Flour-covered token here to identify its baker.',
      completion: 'The token matches Pip’s bakehouse set. You now know he moved the crank, but you still need to prove why.',
      itemIds: ['flour-token'], clueIds: ['baker-mark'], gives: ['caster-pin'], factId: 'pip-moved-crank',
      fact: 'Pip moved the missing bandstand crank.',
    },
    {
      id: 'prove-caster-failure', placeId: 'repair-bench', family: 'compare-clues',
      prompt: 'Use the Short caster pin here to establish how the trolley failed.',
      completion: 'The caster pin failed under the load. Pip needed a strong lever before the cake trolley tipped.',
      itemIds: ['caster-pin'], clueIds: ['wheel-gouge'], gives: ['delivery-slip'], factId: 'trolley-needed-rescue',
      fact: 'The cake trolley needed an urgent rescue when its caster pin failed.',
      entityRefs: [{ kind: 'item', id: 'caster-pin' }],
    },
    {
      id: 'trace-overload', placeId: 'printery', family: 'read-clue',
      prompt: 'Use the Raffle delivery slip here to trace the extra load on the trolley.',
      completion: 'The three raffle crates were stacked with the cakes, overloading the trolley and causing the caster to fail.',
      itemIds: ['delivery-slip'], clueIds: ['committee-count'], gives: ['lock-register'], factId: 'raffle-crates-overloaded',
      fact: 'Misrouted raffle crates overloaded the cake trolley and caused the caster to fail.',
    },
    {
      id: 'clear-sabotage-theory', placeId: 'committee-hut', family: 'compare-clues',
      prompt: 'Use the Lock register here to prove when the crank was moved.',
      completion: 'The equipment-shed record shows that Pip opened the lock after the trolley accident. The evidence rules out an earlier theft or deliberate damage.',
      itemIds: ['lock-register'], clueIds: ['clock-card'], gives: ['spare-axle'], factId: 'rescue-not-sabotage',
      fact: 'The timing proves Pip’s removal of the crank followed a real trolley accident rather than deliberate damage.',
    },
    {
      id: 'repair-trolley', placeId: 'bicycle-shed', family: 'help-character',
      prompt: 'Use the Spare axle here so Hettie can repair the trolley.',
      completion: 'Hettie fits the spare axle and checks the wheels. The repaired trolley can carry the cakes safely again.',
      itemIds: ['spare-axle'], gives: ['prop-chit'], factId: 'trolley-repaired',
      fact: 'You worked with Hettie to repair the trolley safely.',
    },
    {
      id: 'recover-crank', placeId: 'prop-shed', family: 'read-clue',
      prompt: 'Use the Equipment storage chit here to collect the missing crank.',
      completion: 'The crisis box opens. The crank is clean, intact and ready to return to the bandstand.',
      itemIds: ['prop-chit'], gives: ['brass-crank'], factId: 'crank-recovered',
      fact: 'You recovered the borrowed crank from the equipment shed.',
    },
    {
      id: 'raise-bandstand', placeId: 'field-kitchen', family: 'use-item',
      prompt: 'Use the Brass turning handle here to test and refit the crank.',
      completion: 'You test the crank, fit it to the stand and raise the canopy. The bandstand is ready for the opening.',
      itemIds: ['brass-crank'], clueIds: ['safe-test'], gives: ['start-bell'], factId: 'bandstand-restored',
      fact: 'You tested and refitted the crank, restoring the bandstand canopy.',
    },
    {
      id: 'ring-start-bell', placeId: 'fete-field', family: 'use-item',
      prompt: 'Use the Start bell here to ring it and get the festival under way.',
      completion: 'You ring the start bell. The band tunes up, the judges open their books and the cake trolley rolls into place.',
      itemIds: ['start-bell'], factId: 'fete-restarted',
      fact: 'You rang the start bell and restarted the festival.',
    },
  ],
};

const longRun: RunSpec = {
  id: 'disrupted-event-long',
  length: 'long',
  shareWord: 'disruptedevent-long',
  name: 'The Jam-and-Jingles Mix-up',
  introduction: [
    'The Jam-and-Jingles festival is stuck: the bandstand is closed, the cake trolley is damaged and the program has gone to the wrong tents. Etta asks you to work out how the problems connect and get each part ready to open.',
  ].join(' '),
  objective: 'Find the cause of the disruptions, coordinate the repairs and restore the canopy, program and opening bell.',
  ending: [
    'The disruptions came from one rushed cake rescue: three raffle crates overloaded the trolley, a caster pin failed and Pip used the bandstand crank to stop the cakes tipping. A stopped clock and mixed labels hid the sequence, not a planned scheme. You arranged the axle repair, recovered and tested the crank, restored the canopy and returned the program, clapper and start bell. The festival begins with everyone knowing what happened.',
  ].join(' '),
  endingProof: 'The disruptions came from one rushed cake rescue: three raffle crates overloaded the trolley, a caster pin failed and Pip used the bandstand crank to stop the cakes tipping. A stopped clock and mixed labels hid the sequence, not a planned scheme. You arranged the axle repair, recovered and tested the crank, restored the canopy and returned the program, clapper and start bell. The festival begins with everyone knowing what happened.',
  places: [
    { id: 'fete-gate', name: 'Festival gate', description: ['A flour-covered token is stuck beside the closed program board while the queue waits.'] },
    { id: 'bakehouse', name: 'Bakehouse', description: ['Pip Alder waits beside the bakehouse records that can match the flour-covered token.'] },
    { id: 'orchard-lane', name: 'Orchard lane', description: ['A deep rut crosses the route used by the cake trolley.'] },
    { id: 'repair-bench', name: 'Repair bench', description: ['The trolley rests on two cookbooks and a very patient brick.'] },
    { id: 'flour-store', name: 'Flour store', description: ['Sacks and raffle crates share the floor, but not a sensible storage system.'] },
    { id: 'allotment', name: 'Community garden', description: ['Three clean raffle crates wait beside the beans.'] },
    { id: 'committee-hut', name: 'Event committee hut', description: ['The rescue timing record and tool entries are filed beside the trolley alarm sheet.'] },
    { id: 'clock-kiosk', name: 'Clock kiosk', description: ['The stopped clock has a repair tag that fixes the time of Pip’s tool run.'] },
    { id: 'tea-tent', name: 'Tea tent', description: ['Nell keeps the prize cakes level with the help of a folded tea towel.'] },
    { id: 'bicycle-shed', name: 'Bicycle shed', description: ['Hettie has the replacement axle and the trolley safety record ready on her bench.'] },
    { id: 'field-kitchen', name: 'Field kitchen', description: ['The cake trolley has a replacement wheel and waits for the final load test.'] },
    { id: 'tool-store', name: 'Tool store', description: ['The empty hook has a label for the missing bandstand crank.'] },
    { id: 'prop-shed', name: 'Festival equipment shed', description: ['The crisis box holds the borrowed equipment recorded on Pip’s signed chit.'] },
    { id: 'village-library', name: 'Local library', description: ['The bandstand safety note explains where the restored canopy should stop.'] },
    { id: 'bandstand', name: 'Bandstand', description: ['The closed canopy has trapped three violin bows beneath its edge.'] },
    { id: 'flower-tent', name: 'Flower tent', description: ['A giant sunflower leans over the prize table as if judging it.'] },
    { id: 'printery', name: 'Print room', description: ['Mara has the program pages and the corrected delivery labels ready to separate.'] },
    { id: 'score-table', name: 'Score table', description: ['Judging sheets and band rosters sit in two mixed piles under the wrong blue labels.'] },
    { id: 'duck-pond', name: 'Duck pond path', description: ['Two ducks inspect the discarded blue labels with serious disapproval.'] },
    { id: 'marquee', name: 'Judging marquee', description: ['The judges have polished their pencils but not committed to sitting down.'] },
    { id: 'parcel-office', name: 'Parcel office', description: ['A parcel is labelled JAM AND JINGLES in every direction.'] },
    { id: 'bell-gallery', name: 'Bell gallery', description: ['The opening bell waits without its clapper, giving no useful opinions.'] },
    { id: 'music-room', name: 'Music room', description: ['The band is practising the rhythm of tapping its feet.'] },
    { id: 'fete-field', name: 'Festival field', description: ['The crowd cheers every time a helper carries a tool towards the bandstand.'] },
  ],
  characters: [
    {
      id: 'etta', name: 'Etta Mallow', placeId: 'fete-gate',
      description: ['Etta is holding six clipboards, one for each rumour.'],
      motive: ['She wants the real sequence proved so helpers do not blame one another.'],
      conversations: [
        { id: 'mix-up', label: 'The event mix-up', aliases: ['crank', 'program'], response: ['Check the jammed token beside the closed board at the Festival gate, then take it to the Bakehouse. Follow the trolley evidence before sorting the papers and bell.'] },
      ],
    },
    {
      id: 'pip', name: 'Pip Alder', placeId: 'bakehouse',
      description: ['Pip watches the door while dusting an iced apology with more flour.'],
      motive: ['He chose the cakes over the bandstand in a hurry and wants everyone to know the rescue was necessary.'],
      conversations: [
        { id: 'rescue', label: 'The rescue', aliases: ['crank', 'trolley'], response: ['A pin failed with the cakes aboard. I used the bandstand crank to brace the trolley, left it in the crisis box and ran for help. Check the wheel damage and the timing of the rescue.'] },
      ],
    },
    {
      id: 'hettie', name: 'Hettie Wheel', placeId: 'bicycle-shed',
      description: ['Hettie has a measured quietness that makes broken wheels confess.'],
      motive: ['She wants to fit a proper axle before anyone returns tools to another event crew.'],
      conversations: [
        { id: 'repair', label: 'The axle repair', aliases: ['wheel', 'trolley'], response: ['Bring me the Spare axle once you have traced the extra load and timing. I will replace the damaged axle, then Nell Moss can test the trolley.'] },
      ],
    },
    {
      id: 'nell', name: 'Nell Moss', placeId: 'tea-tent',
      description: ['Nell has protected the winning cake from rain, wheels and one impatient goose.'],
      motive: ['She will release the cake trolley only after the repair has been tested.'],
      conversations: [
        { id: 'witness', label: 'The trolley incident', aliases: ['cakes', 'crank'], response: ['The trolley tipped with the prize cake and three raffle crates aboard. Use the witness record to confirm the shared account, then take the replacement axle to Hettie Wheel.'] },
      ],
    },
    {
      id: 'mara', name: 'Mara Quill', placeId: 'printery',
      description: ['Mara prints straight labels and has strong opinions about untidy handwriting.'],
      motive: ['She needs the program returned before the judges read the raffle results aloud.'],
      conversations: [
        { id: 'labels', label: 'The mixed labels', aliases: ['program', 'papers'], response: ['Blue delivery labels mixed the band roster with the judging sheets. Use the Corrected blue labels at the Score table, then return the Program bundle to the Judging marquee.'] },
      ],
    },
    {
      id: 'ollie', name: 'Ollie Bell', placeId: 'bell-gallery',
      description: ['Ollie carries the only event whistle that is louder than Etta’s.'],
      motive: ['He wants the clapper returned and will not ring an incomplete warning.'],
      conversations: [
        { id: 'bell', label: 'The opening bell', aliases: ['clapper', 'start'], response: ['The bell needs the clapper from the misplaced flower-tent parcel. Fit the Bell clapper here, then ring the opening bell at the Festival field.'] },
      ],
    },
  ],
  items: [
    { id: 'flour-token', placeId: 'fete-gate', name: 'Flour-covered token', description: ['A bakehouse token is stuck in jam beside the closed program board.'] },
    { id: 'caster-pin', name: 'Short caster pin', description: ['The trolley pin is short, bent and very free from its wheel.'] },
    { id: 'delivery-slip', name: 'Raffle delivery slip', description: ['Three heavy raffle crates were added to the cake load at the last minute.'], reading: ['Raffle delivery: three heavy crates added to the cake load at the last minute.'] },
    { id: 'clock-tag', name: 'Stopped-clock tag', description: ['A repair tag fixes the clock stop between the trolley alarm and Pip’s tool run.'], reading: ['Clock repair: stopped after the trolley alarm and before Pip’s tool run.'] },
    { id: 'witness-card', name: 'Helpers’ witness card', description: ['Etta, Nell and Pip each wrote down the same emergency in three different handwritings.'], reading: ['Witness card: Etta, Nell and Pip each recorded the same trolley emergency.'] },
    { id: 'spare-axle', name: 'Spare axle', description: ['The long replacement axle is rated for the full cake trolley.'] },
    { id: 'prop-chit', name: 'Crisis-box chit', description: ['Pip signed where he left the borrowed crank and noted when it should return.'], reading: ['Crisis-box chit: borrowed crank left in the crisis box. Return it after the emergency. Signed by Pip.'] },
    { id: 'brass-crank', name: 'Brass turning handle', description: ['The complete turning handle is marked with the bandstand serial number and is the missing crank.'] },
    { id: 'programme-bundle', name: 'Program bundle', description: ['Band rosters and judging sheets were tied together with the same blue label.'], reading: ['Program bundle: band rosters and judging sheets, both marked with a blue label.'] },
    { id: 'corrected-labels', name: 'Corrected blue labels', description: ['Mara has printed clear labels for the program and judging bundles.'], reading: ['Corrected labels: program bundle; judging bundle.'] },
    { id: 'bell-clapper', name: 'Bell clapper', description: ['The clapper was delivered with the misplaced flower-tent parcel.'] },
    { id: 'start-bell', name: 'Festival starter', description: ['This is the opening bell, ready for the front of the field and away from the brass instruments.'] },
  ],
  clues: [
    { id: 'baker-mark', placeId: 'bakehouse', name: 'Bakehouse token match', text: ['Recorded evidence: The jammed token belongs to Pip’s numbered batch.'] },
    { id: 'wheel-gouge', placeId: 'repair-bench', name: 'Caster damage finding', text: ['Recorded evidence: The wheel failed under sideways load from a top-heavy crate.'] },
    { id: 'crate-count', placeId: 'allotment', name: 'Raffle crate record', text: ['Recorded evidence: Three crates moved from the flour store, matching the extra load on the trolley.'] },
    { id: 'rescue-time', placeId: 'committee-hut', name: 'Rescue timing record', text: ['Recorded evidence: The trolley alarm came before Pip entered the tool store, so the tool run was a response.'] },
    { id: 'trolley-test', placeId: 'bicycle-shed', name: 'Trolley safety result', text: ['Recorded evidence: The repaired trolley rolls straight with the prize cake and raffle labels aboard.'] },
    { id: 'mechanism-note', placeId: 'village-library', name: 'Bandstand safety note', text: ['Recorded evidence: A complete crank must be fitted before anyone tests the canopy.'] },
    { id: 'wrong-label', placeId: 'flower-tent', name: 'Mixed delivery record', text: ['Recorded evidence: The blue parcel label sent music paperwork to the flowers and the clapper to the pond path.'] },
    { id: 'complete-programme', placeId: 'marquee', name: 'Complete program order', text: ['Recorded evidence: Judges and band agree on the order: canopy, papers, clapper, bell.'] },
  ],
  steps: [
    {
      id: 'identify-tool-runner', placeId: 'bakehouse', family: 'compare-clues',
      prompt: 'Use the Flour-covered token here to identify the person who ran for a tool.',
      completion: 'The token identifies Pip as the person who took the crank. His request for help now needs checking against the trolley evidence.',
      itemIds: ['flour-token'], clueIds: ['baker-mark'], gives: ['caster-pin'], factId: 'pip-took-crank',
      fact: 'Pip took the bandstand crank.',
    },
    {
      id: 'prove-caster-failure', placeId: 'repair-bench', family: 'compare-clues',
      prompt: 'Use the Short caster pin here to establish how the trolley failed.',
      completion: 'The short pin bent out of its mount while the trolley carried too much sideways weight. The trolley failed before anyone moved the crank.',
      itemIds: ['caster-pin'], clueIds: ['wheel-gouge'], gives: ['delivery-slip'], factId: 'caster-failed',
      fact: 'The cake trolley stopped because its short caster pin failed under sideways load.',
    },
    {
      id: 'trace-extra-load', placeId: 'allotment', family: 'compare-clues',
      prompt: 'Use the Raffle delivery slip here to trace the extra load.',
      completion: 'The final three raffle crates were stacked with the cakes and pushed the wheel against the kerb. You have found the extra load that caused the failure.',
      itemIds: ['delivery-slip'], clueIds: ['crate-count'], gives: ['clock-tag'], factId: 'raffle-load-caused-failure',
      fact: 'Three misrouted raffle crates overloaded the cake trolley and caused the caster failure.',
    },
    {
      id: 'fix-rescue-timeline', placeId: 'clock-kiosk', family: 'compare-clues',
      prompt: 'Use the Stopped-clock tag here to establish the trolley rescue timing.',
      completion: 'The timing record shows that Pip collected the crank several minutes after the trolley alarm. The tool run was a response, not the start of the disruption.',
      itemIds: ['clock-tag'], clueIds: ['rescue-time'], gives: ['witness-card'], factId: 'rescue-followed-alarm',
      fact: 'Pip collected the crank after the trolley alarm, disproving the theory that he planned the disruption.',
    },
    {
      id: 'confirm-emergency', placeId: 'tea-tent', family: 'read-clue',
      prompt: 'Use the Helpers’ witness card here to confirm the emergency account.',
      completion: 'Nell, Etta and Pip give the same account of the emergency: the trolley tipped with the prize cake and three raffle crates aboard.',
      itemIds: ['witness-card'], gives: ['spare-axle'], factId: 'emergency-confirmed',
      fact: 'Three helpers independently confirmed the emergency that made Pip take the crank.',
    },
    {
      id: 'repair-trolley', placeId: 'bicycle-shed', family: 'help-character',
      prompt: 'Use the Spare axle here so Hettie can complete the trolley repair.',
      completion: 'Hettie replaces the damaged axle. Nell tests the trolley with its full load and confirms that it stays level.',
      itemIds: ['spare-axle'], clueIds: ['trolley-test'], gives: ['prop-chit'], factId: 'trolley-repaired',
      fact: 'You and Hettie repaired and tested the cake trolley.',
    },
    {
      id: 'recover-crank', placeId: 'prop-shed', family: 'read-clue',
      prompt: 'Use the Crisis-box chit here to recover the missing crank.',
      completion: 'The chit opens the crisis box. The complete crank is clean and its serial number is still visible.',
      itemIds: ['prop-chit'], gives: ['brass-crank'], factId: 'crank-recovered',
      fact: 'You recovered the complete brass crank from the crisis box.',
    },
    {
      id: 'restore-canopy', placeId: 'bandstand', family: 'use-item',
      prompt: 'Use the Brass turning handle here to fit the crank and raise the canopy.',
      completion: 'The serial number matches. You fit the crank and raise the canopy to the safe stop described in the library note.',
      itemIds: ['brass-crank'], clueIds: ['mechanism-note'], gives: ['corrected-labels'], factId: 'stage-restored',
      fact: 'You refitted the crank and safely restored the bandstand canopy.',
    },
    {
      id: 'sort-programme', placeId: 'score-table', family: 'compare-clues',
      prompt: 'Use the Corrected blue labels here to separate the program from the judging sheets.',
      completion: 'You relabel the mixed papers and put the band roster and judging sheets into the right bundles.',
      itemIds: ['corrected-labels'], clueIds: ['wrong-label'], gives: ['programme-bundle'], factId: 'programme-sorted',
      fact: 'You corrected the mixed labels and sorted the disrupted program.',
    },
    {
      id: 'return-programme', placeId: 'marquee', family: 'use-item',
      prompt: 'Use the Program bundle here to return the papers to the judging marquee.',
      completion: 'The judges receive the correct sheets and the band receives its running order. Every tent now has the right program.',
      itemIds: ['programme-bundle'], gives: ['bell-clapper'], factId: 'programme-returned',
      fact: 'You returned the complete program to the judging marquee.',
    },
    {
      id: 'refit-clapper', placeId: 'bell-gallery', family: 'use-item',
      prompt: 'Use the Bell clapper here to refit the opening bell.',
      completion: 'Ollie checks the clapper’s swing and secures it in the bell. The opening bell is ready to ring.',
      itemIds: ['bell-clapper'], clueIds: ['complete-programme'], gives: ['start-bell'], factId: 'clapper-restored',
      fact: 'You refitted the misplaced bell clapper.',
    },
    {
      id: 'ring-start-bell', placeId: 'fete-field', family: 'use-item',
      prompt: 'Use the Festival starter here to ring the opening bell and restart the festival.',
      completion: 'You ring the opening bell. The canopy holds, the correct program reaches each tent and the cake trolley arrives level.',
      itemIds: ['start-bell'], factId: 'event-restarted',
      fact: 'You rang the opening bell and restarted the Jam-and-Jingles festival.',
    },
  ],
};

function buildAdventure(spec: RunSpec): FixedAdventure {
  const stepIds = spec.steps.map(({ id }) => id);
  const plotId = spec.id;
  const endingId = `${spec.id}-ending`;
  const pack = {
    genre: 'cosy-mystery',
    startPlaceId: spec.places[0].id,
    places: spec.places,
    exits: spec.places.slice(0, -1).flatMap((place, index) => {
      const next = spec.places[index + 1];
      return [
        { id: `${place.id}-${next.id}`, fromPlaceId: place.id, toPlaceId: next.id, locked: false },
        { id: `${next.id}-${place.id}`, fromPlaceId: next.id, toPlaceId: place.id, locked: false },
      ];
    }),
    characters: spec.characters,
    items: spec.items,
    clues: spec.clues,
    puzzles: spec.steps.map(({ id, placeId, family, prompt, completion }) => ({
      id, placeId, family, prompt: [prompt], completion: [completion],
    })),
    optionalDiscoveries: [],
    plots: [{
      id: plotId,
      name: spec.name,
      introduction: [spec.introduction],
      lengths: {
        short: {
          placeIds: spec.length === 'short' ? spec.places.map(({ id }) => id) : [],
          requiredStepIds: spec.length === 'short' ? stepIds : [],
        },
        medium: {
          placeIds: spec.length === 'medium' ? spec.places.map(({ id }) => id) : [],
          requiredStepIds: spec.length === 'medium' ? stepIds : [],
        },
        long: {
          placeIds: spec.length === 'long' ? spec.places.map(({ id }) => id) : [],
          requiredStepIds: spec.length === 'long' ? stepIds : [],
        },
      },
      dependencies: Object.fromEntries(spec.steps.map(({ id }, index) =>
        [id, index === 0 ? [] : [spec.steps[index - 1].id]])),
      endingIds: [endingId],
    }],
    endings: [{ id: endingId, conditions: {}, text: [spec.ending] }],
    solution: {
      steps: spec.steps.map(({ id, placeId, itemIds, clueIds, gives }, index) => ({
        id,
        placeId,
        conditions: {
          itemsHeld: itemIds,
          ...(clueIds?.length ? { cluesRevealed: clueIds } : {}),
          ...(index ? { stepsDone: [spec.steps[index - 1].id] } : {}),
        },
        effects: (gives ?? []).map((itemId) => ({
          kind: 'give-item' as const,
          itemId,
        })),
      })),
      goal: {
        placeId: spec.places.at(-1)!.id,
        conditions: { stepsDone: stepIds },
      },
    },
  } as const;

  const world: AdventureWorld = {
    startPlaceId: pack.startPlaceId,
    places: pack.places.map(({ id }) => ({ id })),
    exits: pack.exits,
    items: pack.items.map(({ id, ...item }) =>
      'placeId' in item ? { id, placeId: item.placeId } : { id }),
    clues: pack.clues.map(({ id, ...clue }) =>
      'placeId' in clue ? { id, placeId: clue.placeId } : { id }),
    solution: pack.solution,
  };
  const plot = pack.plots[0];

  return {
    id: spec.id,
    shareWord: spec.shareWord,
    settings: {
      length: spec.length,
      genre: 'cosy-mystery',
      catalogueId: spec.id,
    },
    pack,
    world,
    plot,
    proof: {
      facts: spec.steps.map(({ factId, fact, id, entityRefs }) => ({
        id: factId,
        claim: fact,
        sourceStepId: id,
        ...(entityRefs ? { entityRefs } : {}),
      })),
      storyPurpose: {
        text: 'Find out what disrupted the Jam-and-Jingles festival and help the event open safely.',
        factIds: spec.steps.map(({ factId }) => factId),
      },
      objective: {
        text: spec.objective,
        factIds: spec.steps.map(({ factId }) => factId),
      },
      ending: linkEndingProof(
        endingId,
        spec.endingProof,
        spec.steps.map(({ factId }) => factId),
      ),
    },
  };
}

/** Builds the complete short, medium and long disrupted-event Adventures. */
export function createDisruptedEventAdventures(): readonly FixedAdventure[] {
  return [shortRun, mediumRun, longRun].map(buildAdventure);
}
