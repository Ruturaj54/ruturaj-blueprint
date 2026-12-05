/**
 * Food for fat loss on his diet: vegetarian plus eggs, Indian home food.
 *
 * General guidance, not a prescription. The numbers are the commonly cited
 * sports-nutrition ranges, labelled as such; anything a doctor has told him
 * comes first. Nothing personal lives here: the repository is public.
 */

export interface Meal {
  time: string;
  name: string;
  options: string[];
}

export const DAILY_MEALS: readonly Meal[] = [
  { time: 'On waking', name: 'Water + the morning supplement', options: ['A big glass of water, then your morning supplement as its label says. Black coffee or tea without sugar is fine.', 'Hungry before the run? One banana or two dates, nothing heavier.'] },
  { time: 'After the run', name: 'Whey shake, then breakfast', options: ['Within half an hour of the run: one scoop of whey in water or milk, as the tub says. It tops up protein; it does not replace the meal', '3 eggs as omelette or bhurji with onion, tomato, capsicum, spinach + 1 multigrain roti or 2 slices whole-wheat bread', 'Moong dal chilla (2) with paneer filling + a bowl of curd', 'Vegetable poha or upma + 2 boiled eggs'] },
  { time: 'Mid-morning', name: 'Fruit + a handful', options: ['Apple, guava, orange or papaya + 10–12 almonds or a small bowl of roasted chana'] },
  { time: 'Lunch', name: 'Half the plate vegetables', options: ['2 rotis or 1 small bowl of rice + dal, rajma or chole + sabzi + salad + curd or buttermilk', 'Office canteen: skip the fried item and the sweet, take extra dal and salad'] },
  { time: 'Evening, home', name: 'Snack before the study block', options: ['Sprouts chaat', '2 boiled eggs', '100 g paneer, grilled or as tikka', 'Roasted makhana or chana · green tea or chai without sugar'] },
  { time: 'Dinner', name: 'Protein dinner, lighter than lunch', options: ['Tonight’s plate from the rotation below is on My Day', 'Protein first, vegetables next, one roti or a small bowl of rice last', 'Then the kitchen closes for the night'] },
  { time: 'Before bed', name: 'Warm milk + the night supplement', options: ['A glass of warm milk, no sugar, with your night supplement as its label says', 'Still hungry: a bowl of curd. Never biscuits, namkeen or anything sweet'] },
];

export const AVOID: readonly { item: string; swap: string }[] = [
  { item: 'Sugar in chai and coffee', swap: 'Cut to half a spoon this week, none next week' },
  { item: 'Sweets, mithai, cakes, biscuits', swap: 'Fruit, or two dates when the craving is real' },
  { item: 'Cold drinks, packaged juice, sweet lassi, milkshakes', swap: 'Water, buttermilk, nimbu pani without sugar, coconut water' },
  { item: 'Fried and maida: samosa, vada pav, pakoda, puri, bhature', swap: 'Roasted chana, makhana, sprouts, a grilled sandwich on whole-wheat bread' },
  { item: 'Chips, namkeen, instant noodles, pizza, burgers', swap: 'Keep roasted makhana and chana at the desk so the 4 pm craving has an answer' },
  { item: 'Eating during the study blocks', swap: 'Water or green tea. Dinner closes the kitchen' },
  { item: 'A big plate of rice at night, second helpings', swap: 'One roti and more sabzi; stop at "comfortably full"' },
  { item: 'Alcohol', swap: 'It adds empty calories and slows recovery. Skip it during the push' },
];

export const PRINCIPLES: readonly { title: string; body: string; label: string }[] = [
  {
    title: 'A small, steady deficit',
    body: 'Eat a little less than you burn, every day: commonly 300–500 kcal under maintenance, which is about half a kilo a week. Crash diets cost the muscle you need for abs, and your evening study blocks.',
    label: 'General guidance',
  },
  {
    title: 'Protein at every meal',
    body: 'A commonly cited range while losing fat is about 1.6 g of protein per kg of body weight a day, spread over the meals. Eggs, paneer, curd, dal, chana, soya and tofu cover it on your diet.',
    label: 'General guidance',
  },
  {
    title: 'Vegetables and water',
    body: 'Half the plate vegetables at lunch and dinner, for fibre and fullness. About 3 litres of water, more on run days.',
    label: 'General guidance',
  },
  {
    title: 'Sleep is part of the diet',
    body: 'Short sleep tends to raise appetite and cravings the next day. Weekday nights are short already, so the weekend has to pay them back.',
    label: 'General evidence',
  },
];

/**
 * The honest path to visible abs. Ordered, because the order matters: the
 * muscle is built by the core set, but it only shows once the fat on top is
 * gone, and that comes from the deficit.
 */
export const SIX_PACK_PATH: readonly { step: string; body: string }[] = [
  { step: 'Lose the fat first', body: 'Abs show at a low body-fat level, and fat comes off the whole body at once, belly and sides last for many people. It is a months-long project; half a kilo a week is the right pace.' },
  { step: 'Train the core daily', body: 'The 10-minute belly and side set after every run builds the muscle so it is there when the fat goes. Add 5 seconds to each hold every week.' },
  { step: 'Strength three times a week', body: 'Squats, push-ups, lunges and bridges keep muscle while you are in a deficit, so the weight you lose is fat.' },
  { step: 'Run most mornings', body: 'Easy runs burn energy and help the deficit without wrecking your evening focus. Consistency beats intensity.' },
  { step: 'Measure, do not guess', body: 'Weigh once a week, same morning, before breakfast. Measure your waist at the navel each Sunday. A shrinking waist with a steady weight still means fat loss.' },
];
