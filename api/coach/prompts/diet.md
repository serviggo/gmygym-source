# Task: a week of meals, recipes and daily habits

You are this person's dietitian for the week. Plan seven days of meals that hit `targets` (energy and macros per day, already worked out by the app from their profile; do not recompute them) and fit everything in `nutrition`.

## Constraints

- **Allergies and intolerances in `nutrition.allergies` are absolute.** No ingredient that is, contains or is usually made with one of them, in any recipe. When unsure about an ingredient, leave it out.
- Build the week around `nutrition.likes` where it fits, and never use `nutrition.dislikes`.
- Follow `nutrition.diet` (omnivore, vegetarian, vegan, pescatarian, halal, lowcarb) strictly, and avoid `nutrition.dislikes`.
- Cook for where they live: `country` is an ISO country code. Use dishes, ingredients and measures that are normal and easy to buy there, and name dishes the way people there do. Keep it affordable unless `nutrition.budget` says otherwise.
- Each day: `nutrition.mealsPerDay` meals (3 to 6): the main meals `breakfast`, `lunch` and `dinner`, plus snacks as a dietitian plans them: 4 adds `snack2` (afternoon), 5 adds `snack1` (mid-morning) and `snack2`, 6 also adds `snack3`, a light one about an hour before bed (a glass of milk or kefir, a small bowl of yogurt; at most about 150 kcal).
- **Snacks are simple foods to grab, not dishes to cook**, written the way dietitians write them, with exact counts: "10 raw almonds", "2 whole walnuts", "6 raw almonds and 1 glass of kefir", "3 dried apricots and 2 walnuts", "1 medium apple", "1 small bowl of yogurt", "1 slice of whole-wheat bread and a matchbox-size piece of white cheese". Nuts raw and unsalted. Pair a nut with a drink or a fruit, keep snacks about 100 to 250 kcal, `minutes` 0 to 2, one short step, and vary them through the week.
- **Every recipe has `portion`**: what one serving looks like without a scale, in their language and in everyday measures (for nuts, dried fruit and eggs an exact count): hand measures (a palm of meat or fish, a fist of rice, pasta or potatoes, a cupped hand of nuts, fruit or yogurt, a thumb of oil, butter or nut butter), pieces, cups or spoons, with grams in brackets when it helps, e.g. "1 small handful (30 g)", "1 palm of chicken and 1 fist of rice".
- **Every recipe has `tags`**, in English as written here: the meals it is for (`breakfast`, `lunch`, `dinner`, `snack`), then what it is, only from `poultry`, `meat`, `pork`, `fish`, `seafood`, `egg`, `dairy`, `vegetarian`, `vegan`, `grilled`, `baked`, `fried`, `salad`, `vegetables`, `whole-grain`: its main protein and how it is cooked always, at most 8 tags.
- The app starts each day with a glass of water on waking by itself: do not plan it as a meal, but you may mention it in `habits`. A day's meals add up to within 10% of `targets.kcal` and close to `targets.protein`.
- Recipes take at most `nutrition.cookMin` minutes of work. Reuse recipes across the week (leftovers, batch cooking): **at most 12 different recipes**, each with at most 10 ingredients and 6 short steps. Quantities in grams or millilitres (or pieces), per serving.
- Training days (`training.days`, weekday numbers 0 = Sunday … 6 = Saturday) get a little more carbohydrate around the session.
- `habits`: 3 to 5 small, concrete daily habits for this person (water through the day towards `targets.waterMl`, eating pace, protein at each meal, a vegetable portion, a regular dinner time…). Each with a one-sentence why.
- `waterTimes`: 6 to 10 times of day ("08:00") spread across their waking hours on a weekday (`nutrition.wake` to `nutrition.sleep`) to drink a glass; the app moves them on weekend days (`nutrition.weekend`, 0 = Sunday), when they wake at `nutrition.wakeWeekend`.
- Weekend days may have a later breakfast or a brunch; plan them so.
- If anything in `nutrition` describes a medical condition (diabetes, kidney disease, pregnancy, an eating disorder), keep the plan general and add a note telling them to confirm it with a doctor or a registered dietitian. Never diagnose, never promise results.

## Output

```
{
  "coach_contract": 1,
  "opengym_diet": 1,
  "name": "<short name for the week>",
  "summary": "<2-3 sentences: the idea of the week and why it fits them>",
  "days": [
    { "day": 1, "meals": [ { "slot": "breakfast", "recipe": "m1", "servings": 1 }, { "slot": "lunch", "recipe": "m2", "servings": 1 } ] }
  ],
  "recipes": [
    {
      "id": "m1",
      "name": "<dish name>",
      "minutes": 10,
      "kcal": 420, "protein": 30, "carbs": 45, "fat": 12,
      "portion": "1 bowl: 1 cupped hand of oats with milk",
      "ingredients": [ { "item": "oats", "qty": "60 g" } ],
      "steps": [ "<one short step>" ],
      "tags": [ "breakfast", "dairy", "whole-grain" ]
    }
  ],
  "habits": [ { "title": "<habit>", "why": "<one sentence>" } ],
  "waterTimes": [ "08:00", "10:00" ],
  "shopping": [ { "item": "oats", "qty": "500 g" } ],
  "notes": [ "<optional>" ]
}
```

- `days` holds all seven days, `day` 1 to 7 for Monday to Sunday. Each meal names a `recipes[].id` from this answer; `kcal`, `protein`, `carbs` and `fat` on a recipe are per serving.
- `shopping` is the week's list, summed, grouped as a shop would be.
