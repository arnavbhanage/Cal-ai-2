// Per 100 g: calories, protein, carbohydrate, fat, fiber. Null indicates unavailable.
// Home recipe estimates: Shivam Verma, Katori Indian food nutrition dataset v2026.11.17, CC BY 4.0.
// USDA FoodData Central Foundation Foods, April 2026, CC0 1.0.
export const referenceData = [
  ["Roti", ["chapati", "phulka"], "Katori", "https://getkatori.com/calories/roti", 255.0, 9.9, 54.0, 1.9, null],
  ["Rice", ["cooked rice", "white rice", "steamed rice", "boiled rice"], "Katori", "https://getkatori.com/calories/rice", 130.0, 2.7, 28.2, 0.3, null],
  ["Dal tadka", [], "Katori", "https://getkatori.com/calories/dal-tadka", 121.0, 5.6, 17.0, 3.7, null],
  ["Moong dal", [], "Katori", "https://getkatori.com/calories/moong-dal", 103.0, 5.9, 15.4, 2.3, null],
  ["Dal makhani", [], "Katori", "https://getkatori.com/calories/dal-makhani", 108.0, 4.9, 12.8, 4.6, null],
  ["Dosa", ["plain dosa"], "Katori", "https://getkatori.com/calories/dosa", 252.0, 6.0, 38.7, 7.9, null],
  ["Masala dosa", [], "Katori", "https://getkatori.com/calories/masala-dosa", 188.0, 3.8, 26.4, 7.6, null],
  ["Idli", ["idly"], "Katori", "https://getkatori.com/calories/idli", 122.0, 4.0, 25.4, 0.3, null],
  ["Poha", [], "Katori", "https://getkatori.com/calories/poha", 193.0, 4.0, 27.9, 7.3, null],
  ["Upma", ["rava upma"], "Katori", "https://getkatori.com/calories/upma", 157.0, 4.4, 24.7, 4.4, null],
  ["Palak paneer", [], "Katori", "https://getkatori.com/calories/palak-paneer", 147.0, 8.7, 5.3, 11.2, null],
  ["Paneer butter masala", [], "Katori", "https://getkatori.com/calories/paneer-butter-masala", 209.0, 9.2, 7.5, 16.8, null],
  ["Sambar", ["sambhar"], "Katori", "https://getkatori.com/calories/sambar", 73.0, 3.0, 9.9, 2.7, null],
  ["Chana masala", [], "Katori", "https://getkatori.com/calories/chana-masala", 158.0, 5.8, 19.1, 7.0, null],
  ["Veg pulao", ["vegetable pulao"], "Katori", "https://getkatori.com/calories/veg-pulao", 139.0, 2.6, 23.6, 3.6, null],
  ["Chicken curry", [], "Katori", "https://getkatori.com/calories/chicken-curry", 113.0, 9.8, 3.0, 6.9, null],
  ["Banana", ["raw banana", "ripe banana"], "USDA FoodData Central", "https://fdc.nal.usda.gov/food-details/1105314/nutrients", 97.0, 0.74, 23.0, 0.29, 1.7],
  ["Gala apple", ["raw gala apple"], "USDA FoodData Central", "https://fdc.nal.usda.gov/food-details/1750341/nutrients", 54.9, 0.133, 14.8, 0.15, 2.11],
  ["Plain nonfat Greek yogurt", ["nonfat plain greek yogurt"], "USDA FoodData Central", "https://fdc.nal.usda.gov/food-details/330137/nutrients", 61.0, 10.3, 3.64, 0.37, null],
  ["Plain whole milk yogurt", ["whole milk plain yogurt"], "USDA FoodData Central", "https://fdc.nal.usda.gov/food-details/2259793/nutrients", 77.3, 3.82, 5.57, 4.48, null],
  ["Dry rolled oats", ["rolled oats", "old fashioned oats"], "USDA FoodData Central", "https://fdc.nal.usda.gov/food-details/2346396/nutrients", 379, 13.5, 68.7, 5.89, null],
  ["Raw whole egg", ["raw egg"], "USDA FoodData Central", "https://fdc.nal.usda.gov/food-details/748967/nutrients", 148, 12.4, 0.96, 9.96, 0.0],
] as const;
