-- Starter recipes (US-05). Written by the team in its own words. Read-only: isStarter = 1.

INSERT INTO "Recipe" ("name", "cookTimeMinutes", "servings", "steps", "isStarter") VALUES
('Trứng chiên hành lá', 10, 2,
'1. Đập trứng vào bát, thêm nước mắm, đánh đều.
2. Cắt nhỏ hành lá rồi trộn vào trứng.
3. Làm nóng dầu ăn trong chảo, đổ trứng vào.
4. Để lửa vừa, khi mặt dưới vàng thì lật lại, chiên thêm 1 phút.', 1);

INSERT INTO "RecipeIngredient" ("recipeId", "name", "amount")
SELECT "id", 'trứng', '3 quả' FROM "Recipe" WHERE "name" = 'Trứng chiên hành lá' AND "isStarter" = 1
UNION ALL SELECT "id", 'hành lá', '2 cọng' FROM "Recipe" WHERE "name" = 'Trứng chiên hành lá' AND "isStarter" = 1
UNION ALL SELECT "id", 'nước mắm', '1 thìa cà phê' FROM "Recipe" WHERE "name" = 'Trứng chiên hành lá' AND "isStarter" = 1
UNION ALL SELECT "id", 'dầu ăn', '1 thìa canh' FROM "Recipe" WHERE "name" = 'Trứng chiên hành lá' AND "isStarter" = 1;

INSERT INTO "Recipe" ("name", "cookTimeMinutes", "servings", "steps", "isStarter") VALUES
('Canh cà chua trứng', 15, 3,
'1. Cà chua cắt múi cau, hành lá cắt khúc.
2. Đun sôi 700 ml nước, cho cà chua vào nấu 5 phút cho mềm.
3. Đánh tan trứng, rót từ từ vào nồi và khuấy nhẹ.
4. Nêm muối, thả hành lá rồi tắt bếp.', 1);

INSERT INTO "RecipeIngredient" ("recipeId", "name", "amount")
SELECT "id", 'cà chua', '2 quả' FROM "Recipe" WHERE "name" = 'Canh cà chua trứng' AND "isStarter" = 1
UNION ALL SELECT "id", 'trứng', '2 quả' FROM "Recipe" WHERE "name" = 'Canh cà chua trứng' AND "isStarter" = 1
UNION ALL SELECT "id", 'hành lá', '1 cọng' FROM "Recipe" WHERE "name" = 'Canh cà chua trứng' AND "isStarter" = 1
UNION ALL SELECT "id", 'muối', '1/2 thìa cà phê' FROM "Recipe" WHERE "name" = 'Canh cà chua trứng' AND "isStarter" = 1;

INSERT INTO "Recipe" ("name", "cookTimeMinutes", "servings", "steps", "isStarter") VALUES
('Bò xào hành tây', 20, 2,
'1. Thái thịt bò thành lát mỏng, ướp với tỏi băm, nước mắm và tiêu trong 10 phút.
2. Hành tây bổ múi cau.
3. Làm nóng dầu ăn, xào nhanh thịt bò trên lửa lớn đến khi vừa đổi màu thì gắp ra.
4. Xào hành tây 2 phút, cho thịt bò vào đảo đều rồi tắt bếp.', 1);

INSERT INTO "RecipeIngredient" ("recipeId", "name", "amount")
SELECT "id", 'thịt bò', '200 g' FROM "Recipe" WHERE "name" = 'Bò xào hành tây' AND "isStarter" = 1
UNION ALL SELECT "id", 'hành tây', '1 củ' FROM "Recipe" WHERE "name" = 'Bò xào hành tây' AND "isStarter" = 1
UNION ALL SELECT "id", 'tỏi', '2 tép' FROM "Recipe" WHERE "name" = 'Bò xào hành tây' AND "isStarter" = 1
UNION ALL SELECT "id", 'nước mắm', '1 thìa canh' FROM "Recipe" WHERE "name" = 'Bò xào hành tây' AND "isStarter" = 1
UNION ALL SELECT "id", 'tiêu', '1 nhúm' FROM "Recipe" WHERE "name" = 'Bò xào hành tây' AND "isStarter" = 1
UNION ALL SELECT "id", 'dầu ăn', '1 thìa canh' FROM "Recipe" WHERE "name" = 'Bò xào hành tây' AND "isStarter" = 1;
