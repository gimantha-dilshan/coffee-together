import { shuffled } from "./games.ts";

export type Person = { uid: string; name: string };
type Scores = Record<string, { name: string; points: number }>;

/** Each round is about one person: they answer, the others guess. */
export type Know = {
  kind: "know";
  gid: string;
  round: number;
  order: number[];
  about: Person;
  /** Everyone's choice, written once all have chosen. Until then the round is still open. */
  shown: Record<string, { name: string; choice: number }> | null;
  scores: Scores;
};
/** One person's choice, kept in the slice `know:<uid>`. */
export type Answer = { gid: string; round: number; choice: number };

export type Card = "truth" | "dare";
export type Dare = {
  kind: "dare";
  gid: string;
  /** Whose turn it is. */
  who: Person;
  /** The card on the table, if one has been turned over. */
  card: Card | null;
  swaps: number;
  order: Record<Card, number[]>;
  /** How many cards of each pile have been used. */
  used: Record<Card, number>;
  scores: Scores;
};
export const SWAPS = 2;

// The person this round is about finishes the sentence.
export const ABOUT: [string, [string, string, string, string]][] = [
  ["A perfect Sunday starts with", ["Sleeping in", "A walk outside", "A big breakfast", "Getting things done"]],
  ["When I am stressed, I first want", ["Quiet", "Someone to talk to", "Food", "To move my body"]],
  ["The chore I mind the least is", ["Washing dishes", "Laundry", "Cooking", "Taking out the bins"]],
  ["If I won a free ticket, I would go to see", ["Mountains", "A huge city", "A warm beach", "Snow and northern lights"]],
  ["The best present for me is", ["Something handmade", "Something useful", "A trip or a day out", "A total surprise"]],
  ["At a party, you will find me", ["Dancing", "In the kitchen, talking", "With the pet", "Heading home early"]],
  ["My late night snack is", ["Something sweet", "Something salty", "Leftovers", "Nothing, I am asleep"]],
  ["I feel most cared for when someone", ["Says kind words", "Helps me with a task", "Gives me their time", "Remembers small things"]],
  ["The superpower I would take is", ["Flying", "Reading minds", "Stopping time", "Speaking every language"]],
  ["In a film, I would be", ["The hero", "The funny friend", "The clever villain", "The one who survives by hiding"]],
  ["My phone battery is usually", ["Nearly full", "Around half", "Almost dead", "I never look"]],
  ["If plans get cancelled, I feel", ["Secretly happy", "A little sad", "Ready to make new plans", "Annoyed for an hour"]],
  ["The smell I love most is", ["Fresh coffee", "Rain", "Bread in the oven", "Clean sheets"]],
  ["When I get lost, I", ["Ask someone", "Trust my gut", "Stare at the map", "Call it an adventure"]],
  ["My dream home has", ["A big kitchen", "A garden", "A wall of books", "A view of water"]],
  ["The school subject I liked best was", ["Art or music", "Science or maths", "Languages or history", "Sports, or the breaks"]],
  ["I would rather learn to", ["Play the piano", "Cook like a chef", "Surf", "Fix anything"]],
  ["My favourite part of a trip is", ["Planning it", "The food", "Getting lost in new streets", "Coming home"]],
  ["If I had one extra hour a day, I would", ["Sleep", "Read or watch something", "Make something", "Call people I miss"]],
  ["In the morning, please", ["Do not talk to me yet", "Bring me coffee or tea", "Tell me your dreams", "Put music on"]],
  ["The animal most like me is", ["A cat", "A dog", "An owl", "An otter"]],
  ["I say sorry by", ["Saying it right away", "Doing something nice", "Writing it down", "Making a joke first"]],
  ["The weather that suits me is", ["Hot sun", "A cool, bright day", "Rain on the window", "Deep snow"]],
  ["When a song I love comes on, I", ["Sing loudly", "Dance", "Turn it up and listen", "Tell everyone about it"]],
  ["The thing I collect without trying is", ["Photos", "Mugs", "Books", "Open browser tabs"]],
  ["My shopping style is", ["In and out", "Compare everything", "Buy it and return it", "Just looking"]],
  ["If I opened a small shop, it would sell", ["Cakes", "Plants", "Old books", "Strange little things"]],
  ["What makes me laugh most is", ["Bad puns", "People falling over nothing", "Clever remarks", "Animals being silly"]],
  ["On a long drive, I am", ["The driver", "In charge of music", "In charge of snacks", "Asleep"]],
  ["The compliment I like best is", ["You are funny", "You are kind", "You are clever", "You look great"]],
  ["My desk or table is", ["Very tidy", "Tidy enough", "A mess I understand", "Hidden under things"]],
  ["I would be most proud to", ["Write a book", "Run a marathon", "Build a house", "Raise a very good dog"]],
  ["For dinner tonight I would pick", ["Pizza", "Noodles or rice", "Soup", "Breakfast, again"]],
  ["The first thing I notice about people is", ["Their smile", "Their voice", "Their clothes", "How they treat others"]],
  ["If I could visit any time, it would be", ["Ancient times", "My grandparents' youth", "A hundred years from now", "Last summer, again"]],
  ["When I cannot sleep, I", ["Look at my phone", "Think about everything", "Get up for a while", "This never happens"]],
  ["My best quality in a team is", ["Ideas", "Calm", "Getting it finished", "Keeping people cheerful"]],
  ["A hobby I would start tomorrow is", ["Pottery", "Climbing", "Photography", "Growing vegetables"]],
  ["The message I send most is", ["On my way", "Haha", "What shall we eat?", "Did you see this?"]],
  ["I am most stubborn about", ["Food", "Directions", "Being on time", "The room temperature"]],
  ["My ideal evening together is", ["A film and blankets", "Games", "Cooking together", "Talking until late"]],
  ["If my life had a soundtrack, it would be", ["Calm piano", "Loud guitars", "Dance music", "Old love songs"]],
  ["The small thing that saves a bad day is", ["A hug", "Something tasty", "Good news from a friend", "Going to bed early"]],
  ["When I finish something hard, I", ["Celebrate", "Rest", "Start the next thing", "Tell someone at once"]],
];

export const CARDS: Record<Card, string[]> = {
  truth: [
    "What is a small thing someone did for you that you still think about?",
    "What did you believe as a child that makes you smile now?",
    "Which song do you know every word of, even if you never planned to?",
    "What was your first thought about someone in this room?",
    "What is something you are quietly proud of?",
    "Which day from your life would you live again, just to enjoy it?",
    "What do you miss about being ten years old?",
    "What is the kindest thing anyone here has done for you?",
    "What food could you eat every day for a month?",
    "What is a habit of yours that you hope nobody changes?",
    "What did you want to be when you grew up?",
    "What always makes you feel at home?",
    "Which place would you love to show the people in this room?",
    "What is the best advice you ever ignored?",
    "What are you looking forward to right now?",
    "Which film or book has stayed with you the longest?",
    "What is something new you learned this year?",
    "What do you do when nobody is around and the music is good?",
    "What tiny thing annoys you far more than it should?",
    "Who taught you something you use every day, and what was it?",
    "What would you like to be better at?",
    "What is your happiest memory of a rainy day?",
    "What do you think your best friend would say is your best side?",
    "Which of your photos do you look at the most?",
    "What is a dish that tastes like your childhood?",
    "What is one thing you would like to do together one day?",
    "What did you do last week that you would happily do again?",
    "When did you last laugh until it hurt?",
    "What is the nicest message you have ever received?",
    "What is something you changed your mind about?",
    "If you could send one line to yourself five years ago, what would it say?",
    "What do you find beautiful that others walk past?",
    "What is the best gift you ever gave someone?",
    "Which sound do you love?",
    "What do you admire about someone in this room?",
    "What is a dream you have not said out loud in a while?",
    "What helps you when you feel far from the people you love?",
    "Which skill would you like someone here to teach you?",
    "What is the best meal you ever shared with someone?",
    "What makes an ordinary day a good one for you?",
    "What were you wrong about in a funny way?",
    "What would your perfect birthday look like, from morning to night?",
  ],
  dare: [
    "Hum a song until someone guesses it.",
    "Tell the story of your day as if it were a film trailer.",
    "Give everyone here one honest compliment.",
    "Talk like a weather reporter and describe the room you are in.",
    "Draw your mood as a doodle in chat, in ten seconds.",
    "Sing the next thing you say.",
    "Describe your lunch as if it cost a fortune.",
    "Make three animal sounds and let the others guess them.",
    "Write a two line poem in chat about coffee.",
    "Whisper for one full minute, whatever happens.",
    "Tell a joke. If nobody laughs, tell another one.",
    "Name ten kinds of fruit in fifteen seconds. Someone else counts.",
    "Explain your job or studies using only words a small child knows.",
    "Tell the plot of a film badly until someone guesses the title.",
    "Send five emoji that sum up your week, and let the others explain them.",
    "Speak in rhyme until your next turn, or for as long as you can.",
    "Invent a new holiday and tell everyone how to celebrate it.",
    "Do your best impression of a train announcement.",
    "Tell everyone what you would cook for them, course by course.",
    "Say the alphabet backwards, as far as you get.",
    "Pick an object near you and sell it to the others in thirty seconds.",
    "Give the person who speaks next a royal title and use it until your next turn.",
    "Find something blue near you and tell its story, true or not.",
    "Make up a short bedtime story with a teapot in it.",
    "Sing Happy Birthday to someone whose birthday is not today.",
    "Tell two true things and one lie about yourself. The others guess the lie.",
    "Read your last sent emoji out loud as a full sentence.",
    "Beat a rhythm on your table and have the others copy it.",
    "Describe someone in this room using only good words and no name. The others guess who.",
    "Talk about bananas for thirty seconds without stopping.",
    "Do a sports commentary of someone making a cup of tea.",
    "Teach everyone one word in another language, or a word you made up.",
    "Write a chat message with your eyes closed and send it as it is.",
    "Let the others choose a word. Use it in your next three sentences.",
    "Plan a perfect day out for everyone here, in one minute.",
    "Say a tongue twister three times, faster each time.",
    "Laugh like a film villain, then thank everyone politely.",
    "Draw your dream house in chat with no more than ten lines.",
    "Pick a sticker for each person here and say why it fits.",
    "Count down from twenty in the most dramatic voice you have.",
    "Ask someone here a question you have never asked them before.",
    "Name a song that makes you think of someone here, and say why.",
  ],
};

export const freshKnow = (gid: string, about: Person): Know =>
  ({ kind: "know", gid, round: 0, order: shuffled(ABOUT.length), about, shown: null, scores: {} });

export const freshDare = (gid: string, who: Person): Dare => ({
  kind: "dare", gid, who, card: null, swaps: 0, scores: {}, used: { truth: 0, dare: 0 },
  order: { truth: shuffled(CARDS.truth.length), dare: shuffled(CARDS.dare.length) },
});

/** Whoever sits after `uid`. If that person has left, the round of turns starts again. */
export const after = (all: Person[], uid: string): Person => all[(all.findIndex((p) => p.uid === uid) + 1) % all.length];

const point = (scores: Scores, { uid, name }: Person): Scores =>
  ({ ...scores, [uid]: { name, points: (scores[uid]?.points ?? 0) + 1 } });

export const question = (g: Know) => ABOUT[g.order[g.round % g.order.length]];

/** All choices are in: the round with everything on the table. Otherwise null. */
export function openKnow(g: Know, all: Person[], choiceOf: (uid: string) => number | null): Know | null {
  if (g.shown || all.length < 2) return null;
  const truth = choiceOf(g.about.uid);
  // The person it is about may have answered and left. The others can still find out.
  const players = [g.about, ...all.filter((p) => p.uid !== g.about.uid)];
  if (truth === null || players.length < 2) return null;
  const shown: NonNullable<Know["shown"]> = {};
  let scores = g.scores;
  for (const p of players) {
    const choice = choiceOf(p.uid);
    if (choice === null) return null;
    shown[p.uid] = { name: p.name, choice };
    if (p.uid !== g.about.uid && choice === truth) scores = point(scores, p);
  }
  return { ...g, shown, scores };
}

export const nextKnow = (g: Know, all: Person[]): Know =>
  ({ ...g, round: g.round + 1, about: after(all, g.about.uid), shown: null });

export const cardText = (g: Dare) => (g.card ? CARDS[g.card][g.order[g.card][(g.used[g.card] - 1) % g.order[g.card].length]] : "");

export const turnOver = (g: Dare, card: Card): Dare => ({ ...g, card, used: { ...g.used, [card]: g.used[card] + 1 } });

export const swapCard = (g: Dare): Dare => (g.card && g.swaps < SWAPS ? { ...turnOver(g, g.card), swaps: g.swaps + 1 } : g);

export const nextDare = (g: Dare, all: Person[], done: boolean): Dare =>
  ({ ...g, who: after(all, g.who.uid), card: null, swaps: 0, scores: done ? point(g.scores, g.who) : g.scores });

// What another browser sent may be anything, so it is checked before it is shown.
const isObject = (v: any) => !!v && typeof v === "object" && !Array.isArray(v);
const isWord = (v: any) => typeof v === "string" && v.length > 0 && v.length <= 40;
const isCount = (v: any) => Number.isSafeInteger(v) && v >= 0;
const isPerson = (v: any) => isObject(v) && isWord(v.uid) && isWord(v.name);
const isChoice = (v: any) => isCount(v) && v < 4;
const isOrder = (v: any, size: number) =>
  Array.isArray(v) && v.length > 0 && v.length <= size && v.every((n) => isCount(n) && n < size);
const isTable = (v: any, fits: (row: any) => boolean) =>
  isObject(v) && Object.keys(v).length <= 60 && Object.values(v).every((row: any) => isObject(row) && isWord(row.name) && fits(row));
const isScores = (v: any) => isTable(v, (row) => isCount(row.points));

export function readKnow(g: any): Know | null {
  const good = isObject(g) && isWord(g.gid) && isCount(g.round) && isOrder(g.order, ABOUT.length) && isPerson(g.about)
    && (g.shown === null || (isTable(g.shown, (row) => isChoice(row.choice)) && !!g.shown[g.about.uid])) && isScores(g.scores);
  return good ? g : null;
}
export function readDare(g: any): Dare | null {
  const good = isObject(g) && isWord(g.gid) && isPerson(g.who) && isCount(g.swaps) && isScores(g.scores)
    && isObject(g.order) && isOrder(g.order.truth, CARDS.truth.length) && isOrder(g.order.dare, CARDS.dare.length)
    && isObject(g.used) && isCount(g.used.truth) && isCount(g.used.dare)
    && (g.card === null || ((g.card === "truth" || g.card === "dare") && g.used[g.card] > 0));
  return good ? g : null;
}
export const readAnswer = (a: any, g: Know): number | null =>
  isObject(a) && a.gid === g.gid && a.round === g.round && isChoice(a.choice) ? a.choice : null;
