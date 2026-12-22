/* 영문 페이지 (/en/) — 한국 술 · 안주 틈새를 영어권 검색에 맞춰 새로 쓴 글이에요 (번역이 아니에요).
   - 쿠팡 링크는 넣지 않아요 (한국에서만 쓸 수 있어서)
   - 한국어 페이지와 내용이 같은 짝(PAIRS)은 서로 hreflang으로 표시해요
   - scripts/build.mjs가 buildEnglish()를 불러 페이지를 만들어요 */

// 한국어 주소 → 영어 주소 (내용이 같은 페이지만)
export const PAIRS = {
  '/spirits/soju/': '/en/spirits/soju/',
  '/spirits/takju/': '/en/spirits/makgeolli/',
  '/spirits/yakju/': '/en/spirits/cheongju/',
  '/food/tteokbokki/': '/en/food/tteokbokki/',
  '/food/pajeon/': '/en/food/pajeon/',
  '/food/dubukimchi/': '/en/food/dubukimchi/',
  '/food/fishcake-soup/': '/en/food/fishcake-soup/',
  '/food/rolled-omelette/': '/en/food/rolled-omelette/',
  '/food/potato-pancake/': '/en/food/potato-pancake/',
  '/food/suyuk/': '/en/food/suyuk/',
};
const KO_OF = Object.fromEntries(Object.entries(PAIRS).map(([k, v])=>[v, k]));

const PUBLISHED = '2026-12-22';

/* ---------- 술 ---------- */
const SPIRITS = [
  {slug:'soju', koId:'soju', name:'Soju', hangul:'소주', roman:'soju',
    title:'Soju: Alcohol Content, Types & How to Drink It | Jigger',
    desc:'What soju is, how strong it is (16–17% for green-bottle soju, up to 45% for traditional), the main types, and how Koreans drink it.',
    lead:'Soju is Korea\'s most popular drink: a clear spirit that is light enough to sip with dinner and neutral enough to go with almost any food. The green bottle you see in Korean dramas is only one kind of it.',
    spec:[['Made from','Rice, barley or other grains; mass-market soju uses diluted neutral spirit'], ['Alcohol','16–17% for green-bottle soju · 17–45% for traditional distilled soju'], ['Bottle','360 ml (about 7 small shots)'], ['Serve','Well chilled, in small shot glasses']],
    types:[['Green-bottle (diluted) soju','16–17%','Neutral spirit from continuous distillation, diluted with water and lightly sweetened. Clean, slightly sweet and cheap. This is what most people mean by "soju".'],
      ['Fruit-flavored soju','12–13%','The same base with grapefruit, peach, green grape or plum flavor. Sweeter and easier for beginners.'],
      ['Traditional distilled soju','17–45%','Grain is fermented, then distilled in a pot still, so the rice or barley aroma stays. Andong soju is the classic example. Sip it like a fine spirit.']],
    body:[
      ['Why is soju so light now?', `<p>For decades, green-bottle soju was 25%. Since the late 2000s brands have kept lowering it, and most are now around 16–17%. That is about a third of the strength of vodka, which is why soju is drunk in shots alongside a meal rather than on its own.</p>`],
      ['How to drink it', `<ul class="plist">
          <li><b>Cold</b>: keep the bottle in the fridge. Warm soju tastes sharp.</li>
          <li><b>In shot glasses</b>: pour small amounts and drink over a long dinner.</li>
          <li><b>With food</b>: soju is almost never drunk without <a href="/en/guides/what-to-eat-with-soju/">anju (food made for drinking)</a>.</li>
          <li><b>Pour for others</b>: you fill your friends\' glasses, not your own. See <a href="/en/guides/how-to-drink-soju/">Korean drinking etiquette</a>.</li>
        </ul>`],
      ['Soju vs. vodka vs. sake', `<table class="ptable"><thead><tr><th></th><th>Alcohol</th><th>Taste</th></tr></thead><tbody>
          <tr><th scope="row">Soju (green bottle)</th><td>16–17%</td><td>Clean, slightly sweet</td></tr>
          <tr><th scope="row">Vodka</th><td>37.5–40%</td><td>Neutral, stronger burn</td></tr>
          <tr><th scope="row">Sake</th><td>15–16%</td><td>Rice aroma, brewed (not distilled)</td></tr>
        </tbody></table>
        <p class="note">Labels vary by brand. The bottle always shows the exact percentage.</p>`]
    ],
    foods:['fishcake-soup', 'tteokbokki', 'suyuk', 'dubukimchi'], guides:['soju-cocktails', 'how-to-drink-soju', 'what-to-eat-with-soju']},
  {slug:'makgeolli', koId:'takju', name:'Makgeolli', hangul:'막걸리', roman:'makgeolli',
    title:'Makgeolli: Korean Rice Wine ABV, Taste & Pairings | Jigger',
    desc:'Makgeolli is a milky, lightly sparkling Korean rice wine at about 6%. What it tastes like, live vs. pasteurized, and what to eat with it.',
    lead:'Makgeolli is Korea\'s oldest alcoholic drink: rice brewed with nuruk, a traditional fermentation starter, and left unfiltered. It is milky, a little fizzy, gently sweet and sour, and only about 6% alcohol.',
    spec:[['Made from','Rice, nuruk (fermentation starter), water'], ['Alcohol','About 6% (6–8%)'], ['Taste','Creamy, lightly sparkling, sweet and tangy'], ['Serve','Cold, in a bowl or a short glass']],
    types:[['Live (saeng) makgeolli','About 6%','Unpasteurized, so the yeast is still alive. Fresher and fizzier, but it keeps changing in the bottle. Store in the fridge and drink within about 10 days.'],
      ['Pasteurized makgeolli','About 6%','Heat-treated to stop fermentation. Milder and less fizzy, but it lasts for months. This is the kind most often exported.']],
    body:[
      ['What makes it different', `<p>In makgeolli, starch turns into sugar and sugar turns into alcohol at the same time, in one pot. This is a traditional Korean way of brewing, and it gives makgeolli its mix of sweetness and tang. Because it is not filtered, the rice sediment settles at the bottom of the bottle.</p>`],
      ['How to serve it', `<ul class="plist">
          <li><b>Mix gently</b>: turn the bottle upside down slowly a few times. Do not shake it hard: live makgeolli is carbonated and can spray.</li>
          <li><b>Open slowly</b>: loosen the cap a little, let the gas out, then open.</li>
          <li><b>Serve cold</b>: in a bowl if you have one, the way it is served at traditional pubs.</li>
        </ul>`],
      ['Makgeolli and rainy days', `<p>In Korea, rain means makgeolli and <a href="/en/food/pajeon/">pajeon</a> (savory pancakes). People say the sound of rain is like a pancake sizzling in the pan. Whatever the reason, crisp, oily pancakes and cold, tangy makgeolli are a perfect match. More in our <a href="/en/guides/makgeolli-guide/">makgeolli guide</a>.</p>`]
    ],
    foods:['pajeon', 'potato-pancake', 'dubukimchi', 'rolled-omelette'], guides:['makgeolli-guide', 'what-to-eat-with-soju']},
  {slug:'cheongju', koId:'yakju', name:'Cheongju', hangul:'청주 · 약주', roman:'cheongju · yakju',
    title:'Cheongju: Korean Clear Rice Wine Explained | Jigger',
    desc:'Cheongju is clear Korean rice wine at 13–16%, brewed like makgeolli and then filtered. How it differs from sake and makgeolli, and how to serve it.',
    lead:'Cheongju is what you get when you brew makgeolli and then let it settle and filter it clear. It is smooth, lightly sweet and around 13–16% alcohol, and it is the drink Korean families offer at ancestral rites during the holidays.',
    spec:[['Made from','Rice, nuruk (fermentation starter), water'], ['Alcohol','13–16%'], ['Types','Cheongju · yakju (with herbs or flowers)'], ['Serve','Chilled, or gently warmed in winter']],
    types:[['Cheongju','13–16%','Brewed only from rice, nuruk and water, then filtered clear.'],
      ['Yakju','11–15%','Clear rice wine brewed with extra ingredients such as medicinal herbs or flowers. The name means "medicine wine", though it is a drink, not a medicine.']],
    body:[
      ['Cheongju vs. sake vs. makgeolli', `<table class="ptable"><thead><tr><th></th><th>Alcohol</th><th>Look</th></tr></thead><tbody>
          <tr><th scope="row">Makgeolli</th><td>About 6%</td><td>Milky, unfiltered</td></tr>
          <tr><th scope="row">Cheongju</th><td>13–16%</td><td>Clear, filtered</td></tr>
          <tr><th scope="row">Japanese sake</th><td>15–16%</td><td>Clear, filtered</td></tr>
        </tbody></table>
        <p>Cheongju and sake are close cousins. The main difference is the starter: Korean nuruk brings more earthy, fruity notes than the koji used for sake.</p>`],
      ['When Koreans drink it', `<p>Cheongju is the drink of Seollal (Lunar New Year) and Chuseok (the harvest festival), when it is poured for ancestors and then shared at the table. It is also a good choice for a calm dinner: gentle enough for <a href="/en/food/fishcake-soup/">fish cake soup</a> or <a href="/en/food/suyuk/">boiled pork</a>, and easy to sip.</p>`]
    ],
    foods:['suyuk', 'fishcake-soup', 'potato-pancake', 'pajeon'], guides:['makgeolli-guide', 'what-to-eat-with-soju']},
];
const SP = Object.fromEntries(SPIRITS.map(s=>[s.slug, s]));

/* ---------- 안주 ---------- */
// drinks: 어울리는 술 (영어 술 페이지 slug)
const FOODS = [
  {id:'tteokbokki', name:'Tteokbokki', hangul:'떡볶이', what:'Spicy Korean rice cakes',
    title:'Tteokbokki Recipe: Spicy Rice Cakes to Pair with Soju | Jigger',
    desc:'Easy tteokbokki in 20 minutes: chewy rice cakes and fish cakes in a sweet, spicy gochujang sauce. A classic anju for soju and beer.',
    lead:'Chewy rice cakes simmered in a sweet and spicy gochujang sauce. It is street food, comfort food and one of the most loved anju (drinking food) in Korea: soju cools the heat, and beer washes it down.',
    serves:'2', time:'20 min', level:'Easy', drinks:['soju'],
    ings:['10 oz (300 g) tteok (cylinder rice cakes)', '2 sheets Korean fish cake (eomuk)', '1 green onion', '2 tbsp gochujang (Korean chili paste)', '1 tbsp gochugaru (Korean chili flakes)', '1 tbsp sugar', '1 tbsp soy sauce', '1⅔ cups (400 ml) water'],
    steps:['Stir the gochujang, gochugaru, sugar and soy sauce into the water and bring to a boil.', 'Add the rice cakes and simmer over medium heat, stirring so they do not stick.', 'Add the fish cakes and green onion, and cook until the sauce is thick and glossy.'],
    tips:['If your rice cakes are refrigerated or frozen and hard, soak them in warm water for 10 minutes first.', 'Find tteok, eomuk, gochujang and gochugaru at a Korean or Asian grocery store.']},
  {id:'pajeon', name:'Kimchi Pajeon', hangul:'김치파전', what:'Kimchi and scallion pancake',
    title:'Kimchi Pajeon Recipe: The Pancake for Makgeolli | Jigger',
    desc:'Crispy kimchi pajeon (Korean scallion pancake) in 25 minutes, plus the dipping sauce. The classic pairing for makgeolli on a rainy day.',
    lead:'A thin, crispy pancake full of sour kimchi and scallions. Oily, savory jeon (pancakes) are the classic partner for makgeolli, and on rainy days in Korea, everyone seems to want both.',
    serves:'2–3', time:'25 min', level:'Medium', drinks:['makgeolli', 'cheongju'],
    ings:['1 cup Korean pancake mix (buchim-garu), or ¾ cup flour + ¼ cup potato starch + a pinch of salt', '1 cup cold water', '1 cup sour kimchi, chopped', 'A handful of scallions, cut into short lengths', 'Cooking oil'],
    steps:['Mix the pancake mix and cold water into a batter.', 'Stir in the kimchi and scallions.', 'Heat a pan with plenty of oil and spread the batter thin.', 'Fry both sides until golden and crisp, then cut into bite-size pieces.'],
    tips:['Dipping sauce: equal parts soy sauce and vinegar, with a pinch of chili flakes.', 'Older, more sour kimchi gives a better pancake than fresh kimchi.']},
  {id:'dubukimchi', name:'Dubu Kimchi', hangul:'두부김치', what:'Tofu with stir-fried kimchi',
    title:'Dubu Kimchi Recipe: Tofu with Stir-Fried Kimchi | Jigger',
    desc:'Dubu kimchi: warm tofu slices with sweet and spicy stir-fried kimchi and pork. A simple Korean bar snack for soju or makgeolli.',
    lead:'Soft, warm tofu next to kimchi stir-fried with pork until sweet and a little caramelized. Mild and spicy in one bite, it goes with soju and makgeolli alike, and it is on the menu of almost every Korean pub.',
    serves:'2–3', time:'25 min', level:'Medium', drinks:['soju', 'makgeolli'],
    ings:['1 block firm tofu (about 10–14 oz / 300–400 g)', '1 cup sour kimchi', '3½ oz (100 g) pork belly or shoulder, sliced (optional)', 'Sesame oil and sugar, to taste'],
    steps:['Simmer the whole block of tofu in boiling water for about 3 minutes, then slice it.', 'Stir-fry the kimchi and pork in a pan. Season with a little sugar and sesame oil.', 'Serve the kimchi next to the warm tofu.'],
    tips:['Sprinkle toasted sesame seeds on top for a nutty finish.']},
  {id:'fishcake-soup', name:'Fish Cake Soup', hangul:'어묵탕', what:'Eomuk-tang, hot fish cake soup',
    title:'Korean Fish Cake Soup (Eomuktang): The Soju Classic | Jigger',
    desc:'Korean fish cake soup (eomuk-tang) in 25 minutes with radish and kelp broth. The warm, light soup Koreans pair with soju.',
    lead:'Skewered fish cakes in a clear, light broth of radish and kelp. Hot soup next to a cold shot of soju is one of the most Korean combinations there is, from street carts to home tables.',
    serves:'2–3', time:'25 min', level:'Easy', drinks:['soju', 'cheongju'],
    ings:['10 oz (300 g) assorted Korean fish cakes', '¼ Korean radish (mu) or daikon', '1 piece dried kelp (dashima), about 4 in / 10 cm', '1 tbsp soup soy sauce (guk-ganjang), or regular soy sauce', 'Green onion and Korean green chili, to finish', '4 cups (1 L) water'],
    steps:['Simmer the kelp and thick slices of radish in the water for about 15 minutes to make the broth.', 'Remove the kelp and season the broth with soy sauce.', 'Thread the fish cakes onto skewers if you like, add them, and simmer for 5 more minutes.', 'Top with green onion and chili.'],
    tips:['Keep the pot on a portable burner at the table so the soup stays hot all night.']},
  {id:'rolled-omelette', name:'Rolled Omelette', hangul:'계란말이', what:'Gyeran-mari',
    title:'Gyeran-mari: Korean Rolled Omelette for Drinking | Jigger',
    desc:'Gyeran-mari, the Korean rolled omelette with scallions and carrot, in 15 minutes. A soft, mild anju that tames soju and suits makgeolli.',
    lead:'Eggs rolled up in thin layers with scallions and carrot, then sliced into thick rounds. Soft and mild, gyeran-mari softens the bite of soju and keeps everyone happy between spicier dishes.',
    serves:'2–3', time:'15 min', level:'Medium', drinks:['soju', 'makgeolli'],
    ings:['4 eggs', '2 scallions, finely chopped', 'A little carrot, finely chopped', 'A pinch of salt', 'Cooking oil'],
    steps:['Beat the eggs with the scallions, carrot and salt.', 'Heat a lightly oiled pan over low heat and pour in a third of the egg.', 'When it is half set, roll it up from one end. Pour in a little more egg, let it join the roll, and keep rolling.', 'Let it cool for a minute, then slice thickly.'],
    tips:['Low heat is the secret: the egg should set without browning.']},
  {id:'potato-pancake', name:'Potato Pancake', hangul:'감자전', what:'Gamja-jeon',
    title:'Gamja-jeon: Crispy Korean Potato Pancake | Jigger',
    desc:'Gamja-jeon, the Korean potato pancake: crispy outside, chewy inside, made from grated potato. A favorite with makgeolli.',
    lead:'Grated potato fried into a thin pancake that is crisp at the edges and chewy in the middle. Made with little more than potatoes and salt, it is one of the best things to eat with makgeolli.',
    serves:'2', time:'25 min', level:'Medium', drinks:['makgeolli', 'cheongju'],
    ings:['3 potatoes', 'A pinch of salt', '2 tbsp pancake mix or flour (optional)', '1 green chili, chopped', 'Cooking oil'],
    steps:['Peel the potatoes and grate them finely.', 'Drain the liquid through a sieve. Let the starch settle at the bottom of the liquid, pour off the water, and mix the starch back in.', 'Season with salt and add the chili.', 'Spread thin in a well-oiled pan and fry both sides until crisp.'],
    tips:['Do not skip putting the starch back in: it is what makes the pancake chewy.']},
  {id:'suyuk', name:'Boiled Pork Slices', hangul:'수육', what:'Suyuk, the base of bossam',
    title:'Suyuk (Korean Boiled Pork) to Pair with Soju | Jigger',
    desc:'Suyuk: pork belly simmered with doenjang, garlic and green onion until tender, sliced and served with kimchi. Great with soju or cheongju.',
    lead:'Pork belly or shoulder simmered with soybean paste, garlic and green onion until tender, then sliced thin and eaten with kimchi and salted shrimp. Wrap it in cabbage and you have bossam. Rich but clean, it suits soju and cheongju.',
    serves:'3–4', time:'1 hour', level:'Medium', drinks:['soju', 'cheongju'],
    ings:['1.3 lb (600 g) pork belly or shoulder, in one piece', '1 tbsp doenjang (Korean soybean paste)', '1 green onion', '5 cloves garlic', 'A few black peppercorns', 'Salted shrimp (saeujeot) and kimchi, to serve'],
    steps:['Bring a pot of water to a boil with the doenjang, green onion, garlic and peppercorns.', 'Add the pork, cover, and simmer over medium-low heat for about 50 minutes.', 'Poke it with a chopstick: when no pink juice comes out, take it out and let it rest.', 'Slice thin and serve with salted shrimp and kimchi.'],
    tips:['The doenjang removes the porky smell; you will not taste it much in the meat.']},
];
const FD = Object.fromEntries(FOODS.map(f=>[f.id, f]));

/* ---------- 가이드 ---------- */
const GUIDES = [
  {slug:'soju-cocktails', eyebrow:'Soju Cocktails', img:['food', 'tteokbokki'],
    title:'7 Easy Soju Cocktails (Yogurt Soju, Somaek & More) | Jigger',
    h1:'7 easy soju cocktails Koreans actually drink',
    desc:'Somaek, yogurt soju, watermelon soju and more: 7 easy soju cocktails from Korean bars and homes, with simple ratios and approximate ABV.',
    lead:'Korean soju cocktails are not about fancy bar tools. They are quick mixes made at the table with whatever is in the fridge. Here are the ones you will actually see in Korea, with easy measurements.',
    sections:[
      ['Before you start', `<p>All the recipes use green-bottle soju at about 16.5%. One bottle is 360 ml, and a soju shot glass holds about 50 ml. The alcohol percentages below are estimates for these amounts.</p>`],
      ['1. Somaek (soju + beer)', `<p>The most famous one. <b>So</b>ju + <b>maek</b>ju (beer). Pour one shot of soju into a beer glass and top it with beer. Many Koreans swear by a 3:7 soju-to-beer ratio.</p>
        <ul class="plist"><li><b>Mix</b>: 1 shot soju (50 ml) + about 120 ml lager</li><li><b>Strength</b>: about 8%</li><li><b>Tip</b>: the "soju bomb" is the same drink, with the shot glass dropped into the beer.</li></ul>`],
      ['2. Yogurt soju', `<p>Soju mixed with a small bottle of Korean drinkable yogurt (Yakult-style) and lemon-lime soda. Sweet, creamy and dangerously easy to drink.</p>
        <ul class="plist"><li><b>Mix</b>: 1 bottle soju + 3 small drinkable yogurts (65 ml each) + 1 cup (250 ml) lemon-lime soda</li><li><b>Strength</b>: about 7%</li><li><b>Serves</b>: 4–5, in a pitcher with ice</li></ul>`],
      ['3. Watermelon soju', `<p>A summer party drink served in a hollowed-out watermelon. Blend the flesh, strain, and mix.</p>
        <ul class="plist"><li><b>Mix</b>: 2 cups (480 ml) watermelon juice + 1 bottle soju + 1 cup (240 ml) lemon-lime soda</li><li><b>Strength</b>: about 5%</li></ul>`],
      ['4. Yuja soju', `<p>Yuja-cha is a Korean citron "tea" sold as a marmalade in jars. Stir a spoonful into soju and soda water for a bright, fragrant highball. It works warm, too.</p>
        <ul class="plist"><li><b>Mix</b>: 2 tbsp yuja-cha + 1 shot soju (50 ml) + ½ cup (100 ml) soda water, over ice</li><li><b>Strength</b>: about 5%</li></ul>`],
      ['5. Grapefruit soju highball', `<p>A homemade version of the grapefruit soju that sells in every Korean convenience store, with real juice.</p>
        <ul class="plist"><li><b>Mix</b>: 1 shot soju (50 ml) + 60 ml grapefruit juice + 60 ml soda water, over ice</li><li><b>Strength</b>: about 5%</li></ul>`],
      ['6. Soju and lemon-lime soda', `<p>The simplest one, often called "so-sa" from soju and <i>saida</i>, the Korean word for lemon-lime soda.</p>
        <ul class="plist"><li><b>Mix</b>: 1 part soju to 2 parts soda, over ice</li><li><b>Strength</b>: about 5.5%</li></ul>`],
      ['7. Makgeolli and soda (bonus)', `<p>Not soju, but you will see it at the same tables. Mix <a href="/en/spirits/makgeolli/">makgeolli</a> with lemon-lime soda for a lighter, fizzier drink at about 4%.</p>
        <ul class="plist"><li><b>Mix</b>: equal parts makgeolli and lemon-lime soda</li></ul>`],
      ['Drink it the Korean way', `<p>Soju cocktails are made to share, poured for each other and drunk with food. Read <a href="/en/guides/how-to-drink-soju/">how to drink soju</a> for the etiquette, and <a href="/en/guides/what-to-eat-with-soju/">what to eat with soju</a> for the food. Sweet mixes hide the alcohol well, so drink water in between.</p>`]
    ],
    foods:['tteokbokki', 'fishcake-soup', 'dubukimchi', 'rolled-omelette']},
  {slug:'what-to-eat-with-soju', eyebrow:'Anju Guide', img:['food', 'fishcake-soup'],
    title:'What to Eat with Soju: A Guide to Korean Anju | Jigger',
    h1:'What to eat with soju: a guide to Korean anju',
    desc:'In Korea, soju is never drunk without anju, food made for drinking. The best anju for soju, makgeolli and beer, and why they work.',
    lead:'In Korea, you almost never drink without eating. Anju (안주) means food made to go with alcohol, and every drink has its favorites. Here is what to put on the table, and why it works.',
    sections:[
      ['Why soju needs food', `<p>Green-bottle soju is clean, slightly sweet and has very little flavor of its own. That makes it a great partner for strong flavors: it cuts through fat, cools down spice and refreshes your mouth between bites. Korean drinking culture is built around long meals, so the food also slows the drinking down.</p>`],
      ['The best anju by drink', `<table class="ptable"><thead><tr><th>Drink</th><th>Classic anju</th><th>Why</th></tr></thead><tbody>
          <tr><th scope="row"><a href="/en/spirits/soju/">Soju</a></th><td>Hot soups, boiled pork, spicy stir-fries</td><td>Clean and cold, it resets your palate after rich or spicy food</td></tr>
          <tr><th scope="row"><a href="/en/spirits/makgeolli/">Makgeolli</a></th><td>Jeon (savory pancakes), tofu kimchi</td><td>Tangy and creamy, it balances oily, crispy food</td></tr>
          <tr><th scope="row">Beer</th><td>Fried chicken, dried squid, spicy rice cakes</td><td>Bubbles wash down fried and salty food</td></tr>
          <tr><th scope="row"><a href="/en/spirits/cheongju/">Cheongju</a></th><td>Boiled pork, light soups, fish</td><td>Smooth and gentle, it suits delicate flavors</td></tr>
        </tbody></table>`],
      ['Soups: the most Korean choice', `<p>A hot, light broth next to a cold shot is the classic soju pairing. <a href="/en/food/fishcake-soup/">Fish cake soup</a> is the easiest place to start, and the pot can stay on a burner all night.</p>`],
      ['Spicy and savory', `<p><a href="/en/food/tteokbokki/">Tteokbokki</a> and <a href="/en/food/dubukimchi/">dubu kimchi</a> bring heat and sweetness. Soju\'s cold, clean taste is exactly what you want after a spicy bite.</p>`],
      ['Pork', `<p><a href="/en/food/suyuk/">Suyuk</a> (boiled pork) is rich but not greasy, and it is eaten with kimchi and salted shrimp. Grilled pork belly (samgyeopsal) is the other big one, which is why Korean barbecue restaurants sell so much soju.</p>`],
      ['Pancakes for makgeolli', `<p><a href="/en/food/pajeon/">Kimchi pajeon</a> and <a href="/en/food/potato-pancake/">potato pancake</a> are crisp and oily, and the tangy fizz of makgeolli cuts right through them.</p>`],
      ['Something mild', `<p>Keep one gentle dish on the table. A <a href="/en/food/rolled-omelette/">rolled omelette</a> is soft and mild, and gives everyone a break between spicy plates.</p>`]
    ],
    foods:['fishcake-soup', 'tteokbokki', 'suyuk', 'pajeon', 'dubukimchi', 'rolled-omelette']},
  {slug:'how-to-drink-soju', eyebrow:'Etiquette', img:['food', 'suyuk'],
    title:'How to Drink Soju: Korean Drinking Etiquette | Jigger',
    h1:'How to drink soju: Korean drinking etiquette',
    desc:'Pour for others, use two hands, turn away from elders: the Korean drinking etiquette that comes with soju, explained simply.',
    lead:'Drinking soju in Korea comes with a few small rules. You do not need to follow them perfectly, but knowing them makes a big impression on Korean friends, and they make the table feel warmer.',
    sections:[
      ['Never pour your own glass', `<p>You pour for the people around you, and they pour for you. When your glass is empty, someone will fill it. If you want another drink, fill your friend\'s glass first and they will usually return the favor.</p>`],
      ['Wait until the glass is empty', `<p>Koreans usually refill a glass only when it is empty, not when it is half full. If you want to slow down, leave a little in your glass.</p>`],
      ['Two hands for elders', `<ul class="plist">
          <li><b>Pouring</b>: when you pour for someone older or senior to you, hold the bottle with your right hand and support it with your left.</li>
          <li><b>Receiving</b>: hold your glass with both hands, or with one hand supported by the other.</li>
          <li><b>Drinking</b>: in front of an older person, turn your head slightly to the side as you drink.</li>
        </ul>`],
      ['Say cheers', `<p>The words are <b>geonbae</b> (건배, "dry the glass") or simply <b>jjan</b> (짠), the sound of glasses clinking. When you clink with someone older, hold your glass a little lower than theirs.</p>`],
      ['The first shot', `<p>The first glass is often drunk together in one go. After that, everyone sips at their own pace. You will also see people swirl the bottle or flick its neck before opening it: it is a playful habit and has no real purpose today.</p>`],
      ['Know your pace', `<p>Green-bottle soju is about 16–17%, and one 360 ml bottle is roughly seven shots. Eat as you drink (see <a href="/en/guides/what-to-eat-with-soju/">what to eat with soju</a>), drink water in between, and it is fine to say no. The legal drinking age in Korea is 19.</p>`]
    ],
    foods:['suyuk', 'fishcake-soup', 'tteokbokki', 'rolled-omelette']},
  {slug:'makgeolli-guide', eyebrow:'Makgeolli', img:['food', 'pajeon'],
    title:'Makgeolli Guide: How to Serve, Store & Pair It | Jigger',
    h1:'Makgeolli guide: how to open, serve, store and pair it',
    desc:'How to open makgeolli without spraying it, how cold to serve it, how long it keeps, simple makgeolli cocktails and the best food to pair.',
    lead:'Makgeolli is easy to love and a little tricky to handle. It is alive, fizzy and changes over time. Here is everything you need to enjoy a bottle at home.',
    sections:[
      ['Live or pasteurized?', `<p>Check the label. <b>Live (saeng) makgeolli</b> is unpasteurized, fizzier and fresher, and must stay in the fridge. <b>Pasteurized</b> makgeolli is milder and keeps much longer. Outside Korea, pasteurized bottles are more common. More about the types on the <a href="/en/spirits/makgeolli/">makgeolli page</a>.</p>`],
      ['How to open it', `<ul class="plist">
          <li>Turn the bottle upside down slowly two or three times to mix the sediment back in.</li>
          <li>Do not shake it hard. Live makgeolli is carbonated and can spray everywhere.</li>
          <li>Loosen the cap a little, let the gas hiss out, close it, and repeat until it calms down. Then open.</li>
        </ul>
        <p class="note">Some people pour off the clear top layer first to taste it on its own, then mix the rest. Both ways are fine.</p>`],
      ['How to serve it', `<p>Serve it cold, straight from the fridge. Traditional pubs pour it into shallow metal or ceramic bowls with a ladle, but any short glass works.</p>`],
      ['How long does it keep?', `<ul class="plist">
          <li><b>Live makgeolli</b>: in the fridge, about 10 days. It gets more sour and less sweet each day.</li>
          <li><b>Pasteurized makgeolli</b>: several months unopened. Check the date on the bottle.</li>
          <li><b>Once opened</b>: close it tightly, keep it cold and finish it within a day or two.</li>
        </ul>`],
      ['Easy makgeolli cocktails', `<ul class="plist">
          <li><b>Makgeolli and soda</b>: equal parts makgeolli and lemon-lime soda. Lighter and fizzier, about 4%.</li>
          <li><b>Fruit makgeolli</b>: blend a cup of makgeolli with a handful of strawberries or half a banana. Serve right away.</li>
          <li><b>Makgeolli with honey</b>: a spoonful of honey stirred in, for a softer, rounder taste.</li>
        </ul>
        <p>Looking for soju drinks? See <a href="/en/guides/soju-cocktails/">7 easy soju cocktails</a>.</p>`],
      ['What to eat with it', `<p>Crispy, oily pancakes are the classic: <a href="/en/food/pajeon/">kimchi pajeon</a> and <a href="/en/food/potato-pancake/">potato pancake</a>. <a href="/en/food/dubukimchi/">Dubu kimchi</a> is another favorite. Avoid very sweet desserts, which make makgeolli taste sour.</p>`]
    ],
    foods:['pajeon', 'potato-pancake', 'dubukimchi', 'rolled-omelette']},
];
const GD = Object.fromEntries(GUIDES.map(g=>[g.slug, g]));

export const EN_URLS = ['/en/', ...SPIRITS.map(s=>`/en/spirits/${s.slug}/`), ...FOODS.map(f=>`/en/food/${f.id}/`), ...GUIDES.map(g=>`/en/guides/${g.slug}/`)];

/* ---------- 만들기 ---------- */
export function buildEnglish(h){
  const {esc, ld, SITE, GA_TAG, AD_TAG, FONT, D, PHOTOS, hasSm, firstPub} = h;
  const NAV = [['/en/', 'Korean Drinks', 'home'], ['/en/spirits/soju/', 'Soju', 'soju'], ['/en/spirits/makgeolli/', 'Makgeolli', 'makgeolli'], ['/en/guides/soju-cocktails/', 'Soju Cocktails', 'soju-cocktails'], ['/en/guides/what-to-eat-with-soju/', 'Anju', 'what-to-eat-with-soju']];
  const imgUrl = (dir, id, sm) => `/images/${dir}/${sm && hasSm(dir, id) ? 'sm/' : ''}${id}.webp`;
  const org = {'@type':'Organization', name:'Jigger', alternateName:'지거바', url:SITE + '/en/'};

  function crumbs(items){
    const list = {'@context':'https://schema.org', '@type':'BreadcrumbList',
      itemListElement:items.map(([name, url], i)=>({'@type':'ListItem', position:i + 1, name, item:SITE + url}))};
    const nav = `<nav class="crumbs" aria-label="Breadcrumb">${items.map(([name, url], i)=>
      i < items.length - 1 ? `<a href="${url}">${esc(name)}</a><span aria-hidden="true">›</span>` : `<span aria-current="page">${esc(name)}</span>`).join('')}</nav>`;
    return {list, nav};
  }
  function page({url, title, desc, image, section, body, jsonld}){
    const ko = KO_OF[url];
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${GA_TAG}
${AD_TAG}
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<link rel="alternate" hreflang="en" href="${SITE}${url}">
${ko ? `<link rel="alternate" hreflang="ko" href="${SITE}${ko}">\n<link rel="alternate" hreflang="x-default" href="${SITE}${ko}">\n` : ''}<meta property="og:type" content="article">
<meta property="og:site_name" content="Jigger">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#E9E2D3" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#17110C" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/instrument-serif-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/dm-mono-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="${FONT}" media="print" id="fontKo">
<script>(function(l){ function on(){ l.media='all'; } if(l.sheet) on(); else l.addEventListener('load', on); })(document.getElementById('fontKo'));</script>
<noscript><link rel="stylesheet" href="${FONT}"></noscript>
<link rel="stylesheet" href="/page.css">
${jsonld.map(ld).join('\n')}
</head>
<body>
<div class="wrap">
  <header class="top">
    <a class="brand" href="/en/">Jigger</a>
    <nav class="tabs" aria-label="Main menu">${NAV.map(([href, t, k])=>`<a href="${href}"${k === section ? ' aria-current="true"' : ''}>${t}</a>`).join('')}<a href="${ko || '/'}" lang="ko" hreflang="ko">한국어</a></nav>
  </header>
  <main>
${body}
  </main>
  <footer class="foot">
    <span>Jigger · Korean drinks and anju, from Seoul · <a href="https://www.instagram.com/jiggerbarlog/" target="_blank" rel="noopener">Instagram @jiggerbarlog</a></span>
    <span><a href="${ko || '/'}" lang="ko" hreflang="ko">한국어 사이트</a> · <a href="/contact/">Contact</a> · <a href="/privacy/">Privacy (Korean)</a> · For adults of legal drinking age. Please drink responsibly.</span>
  </footer>
</div>
</body>
</html>
`;
  }
  const upd = url => `<p class="upd">First published ${firstPub(url)} · Updated <time datetime="@@MODISO@@">@@MODISO@@</time></p>`;
  const card = (href, dir, id, en, ko, liq) => `<a class="card" href="${href}"><span class="cthumb" style="--liq:${liq}"><img src="${imgUrl(dir, id, true)}" alt="${esc(en)}" width="640" height="640" loading="lazy" decoding="async"></span>
      <span class="cbody"><span class="cname">${esc(en)}</span><span class="cko" lang="ko">${esc(ko)}</span></span></a>`;
  const foodCard = id => { const f = FD[id], k = D.FOOD.find(x=>x.id === id); return card(`/en/food/${id}/`, 'food', id, f.name, f.hangul, k.color); };
  const spiritCard = slug => { const s = SP[slug], k = D.SPIRITS.find(x=>x.id === s.koId); return card(`/en/spirits/${slug}/`, 'spirits', s.koId, s.name, s.hangul, k.liquid); };
  const guideRow = slug => { const g = GD[slug];
    return `<li><a class="mrow" href="/en/guides/${slug}/">
        <img src="${imgUrl(g.img[0], g.img[1], true)}" alt="" width="640" height="640" loading="lazy" decoding="async">
        <span><span class="eyebrow">${esc(g.eyebrow)}</span><b>${esc(g.h1.charAt(0).toUpperCase() + g.h1.slice(1))}</b><span class="mdesc">${esc(g.desc)}</span></span>
      </a></li>`; };
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const pages = [];

  /* 허브 /en/ */
  {
    const url = '/en/';
    const body = `    <section class="hero">
      <span class="eyebrow">Korean Drinks · 한국 술</span>
      <h1>Soju, makgeolli and the food Koreans eat with them</h1>
      <p class="lead">Jigger is a Korean home-bar site from Seoul. These English guides explain Korean drinks the way Koreans actually enjoy them: what to pour, how to pour it, and what to put on the table.</p>
    </section>
    <section class="more">
      <div class="sec-h"><h2>Start here</h2></div>
      <ul class="mlist">${GUIDES.map(g=>guideRow(g.slug)).join('')}</ul>
    </section>
    <section class="more">
      <div class="sec-h"><h2>The drinks</h2></div>
      <div class="cards">${SPIRITS.map(s=>spiritCard(s.slug)).join('')}</div>
    </section>
    <section class="more" id="anju">
      <div class="sec-h"><h2>Anju: Korean food for drinking</h2><span class="prog">${FOODS.length} recipes</span></div>
      <div class="cards">${FOODS.map(f=>foodCard(f.id)).join('')}</div>
    </section>
    <section class="more">
      <div class="sec-h"><h2>About Jigger</h2></div>
      <p class="lead">Jigger (지거바) started as a Korean site for home cocktails, bar snacks and the Korean bartending exam. The Korean site has ${D.RECIPES.length} cocktail recipes and ${D.FOOD.length} anju recipes. <a href="/" lang="ko" hreflang="ko">Visit the Korean site →</a></p>
    </section>`;
    const site = {'@context':'https://schema.org', '@type':'WebSite', '@id':`${SITE}/en/#website`, url:SITE + url, name:'Jigger', alternateName:'지거바', inLanguage:'en', publisher:org};
    pages.push({url, html:page({url, title:'Korean Drinks Guide: Soju, Makgeolli & Anju | Jigger', desc:'English guides to Korean drinks: soju, makgeolli and cheongju, easy soju cocktails, drinking etiquette and anju recipes to pair, from a Korean home bar.', image:`${SITE}/images/spirits/soju.webp`, section:'home', body, jsonld:[site]})});
  }

  /* 술 페이지 */
  for (const s of SPIRITS) {
    const url = `/en/spirits/${s.slug}/`;
    const k = D.SPIRITS.find(x=>x.id === s.koId);
    const c = crumbs([['Jigger', '/en/'], [s.name, url]]);
    const body = `    ${c.nav}
    <article class="item">
      <div class="media" style="--liq:${k.liquid}"><img src="/images/spirits/${s.koId}.webp" alt="${esc(s.name)}" width="800" height="1000" fetchpriority="high"></div>
      <div class="body">
        <span class="eyebrow">Korean Traditional · ${esc(s.roman)}</span>
        <h1 class="title"><span class="en">${esc(s.name)}</span> <span class="ko" lang="ko">${esc(s.hangul)}</span></h1>
        <p class="lead">${esc(s.lead)}</p>
        <dl class="spec">${s.spec.map(([t, d])=>`<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
        <section class="sec">
          <div class="sec-h"><h2>Types and alcohol content</h2><span class="prog">Typical range</span></div>
          <table class="ptable abvt"><tbody>${s.types.map(([n, a])=>`<tr><th scope="row">${esc(n)}</th><td>${esc(a)}</td></tr>`).join('')}</tbody></table>
          <ul class="subtypes">${s.types.map(([n, , d])=>`<li><b>${esc(n)}</b>${esc(d)}</li>`).join('')}</ul>
        </section>
        ${s.body.map(([h2, html])=>`<section class="sec prose">
          <div class="sec-h"><h2>${esc(h2)}</h2></div>
          ${html}
        </section>`).join('\n        ')}
        ${upd(url)}
      </div>
    </article>
    <section class="more">
      <div class="sec-h"><h2>Guides</h2></div>
      <ul class="mlist">${s.guides.map(guideRow).join('')}</ul>
    </section>
    <section class="more">
      <div class="sec-h"><h2>What to eat with ${esc(s.name.toLowerCase())}</h2></div>
      <div class="cards">${s.foods.map(foodCard).join('')}</div>
    </section>
    <section class="more">
      <div class="sec-h"><h2>Other Korean drinks</h2></div>
      <div class="cards">${SPIRITS.filter(x=>x.slug !== s.slug).map(x=>spiritCard(x.slug)).join('')}</div>
    </section>`;
    const article = {'@context':'https://schema.org', '@type':'Article', headline:s.title.replace(/ \| Jigger$/, ''), description:s.desc,
      image:[`${SITE}/images/spirits/${s.koId}.webp`], author:org, publisher:org, datePublished:firstPub(url), dateModified:'@@MODISO@@', inLanguage:'en'};
    pages.push({url, html:page({url, title:s.title, desc:s.desc, image:`${SITE}/images/spirits/${s.koId}.webp`, section:s.slug, body, jsonld:[article, c.list]})});
  }

  /* 안주 페이지 */
  for (const f of FOODS) {
    const url = `/en/food/${f.id}/`;
    const k = D.FOOD.find(x=>x.id === f.id);
    const c = crumbs([['Jigger', '/en/'], ['Anju', '/en/#anju'], [f.name, url]]);
    const others = FOODS.filter(x=>x.id !== f.id && x.drinks.some(d=>f.drinks.includes(d))).slice(0, 4);
    const body = `    ${c.nav}
    <article class="item">
      <div class="media" style="--liq:${k.color}"><img src="/images/food/${f.id}.webp" alt="${esc(f.name)}" width="1000" height="1000" fetchpriority="high"></div>
      <div class="body">
        <span class="eyebrow">Anju · ${esc(f.what)}</span>
        <h1 class="title"><span class="en">${esc(f.name)}</span> <span class="ko" lang="ko">${esc(f.hangul)}</span></h1>
        <p class="lead">${esc(f.lead)}</p>
        <dl class="spec s3">
          <div><dt>Serves</dt><dd>${esc(f.serves)}</dd></div>
          <div><dt>Time</dt><dd>${esc(f.time)}</dd></div>
          <div><dt>Level</dt><dd>${esc(f.level)}</dd></div>
          <div class="wide"><dt>Drink with</dt><dd>${f.drinks.map(d=>`<a href="/en/spirits/${d}/">${esc(SP[d].name)}</a>`).join(' · ')}</dd></div>
        </dl>
        <section class="sec">
          <div class="sec-h"><h2>Ingredients</h2></div>
          <ul class="ings">${f.ings.map(m=>`<li><span class="sw none"></span><span>${esc(m)}</span><span></span></li>`).join('')}</ul>
        </section>
        <section class="sec">
          <div class="sec-h"><h2>How to make it</h2></div>
          <ol class="steps">${f.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
        </section>
        <section class="sec prose">
          <div class="sec-h"><h2>Tips</h2></div>
          <ul class="plist">${f.tips.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
        </section>
        ${upd(url)}
      </div>
    </article>
    <section class="more">
      <div class="sec-h"><h2>More anju</h2></div>
      <div class="cards">${others.map(x=>foodCard(x.id)).join('')}</div>
    </section>
    <section class="more">
      <div class="sec-h"><h2>Guides</h2></div>
      <ul class="mlist">${guideRow('what-to-eat-with-soju')}${guideRow(f.drinks[0] === 'makgeolli' ? 'makgeolli-guide' : 'soju-cocktails')}</ul>
    </section>`;
    const mins = /^(\d+) min$/.exec(f.time), hrs = /^(\d+) hour/.exec(f.time);
    const recipe = {'@context':'https://schema.org', '@type':'Recipe', name:`${f.name} (${f.hangul})`, image:[`${SITE}/images/food/${f.id}.webp`], description:f.lead,
      author:org, datePublished:firstPub(url), dateModified:'@@MODISO@@', recipeCategory:'Appetizer', recipeCuisine:'Korean', recipeYield:`${f.serves} servings`,
      ...(mins ? {totalTime:`PT${mins[1]}M`} : hrs ? {totalTime:`PT${hrs[1]}H`} : {}),
      keywords:[f.name, f.what, 'anju', 'Korean bar snack', ...f.drinks.map(d=>`what to eat with ${SP[d].name.toLowerCase()}`)].join(', '),
      recipeIngredient:f.ings, recipeInstructions:f.steps.map(text=>({'@type':'HowToStep', text}))};
    pages.push({url, html:page({url, title:f.title, desc:f.desc, image:`${SITE}/images/food/${f.id}.webp`, section:'food', body, jsonld:[recipe, c.list]})});
  }

  /* 가이드 */
  for (const g of GUIDES) {
    const url = `/en/guides/${g.slug}/`;
    const c = crumbs([['Jigger', '/en/'], ['Guides', '/en/'], [cap(g.h1), url]]);
    const image = `${SITE}/images/${g.img[0]}/${g.img[1]}.webp`;
    const body = `    ${c.nav}
    <article class="mag">
      <header class="hero">
        <span class="eyebrow">Guide · ${esc(g.eyebrow)}</span>
        <h1>${esc(cap(g.h1))}</h1>
        <p class="lead">${esc(g.lead)}</p>
        <p class="mby">By Jigger · <time datetime="${PUBLISHED}">Dec 22, 2026</time></p>
      </header>
      <figure class="mcover"><img src="/images/${g.img[0]}/${g.img[1]}.webp" alt="${esc(cap(g.h1))}" width="1000" height="1000" fetchpriority="high"></figure>
      ${g.sections.map(([h2, html])=>`<section class="sec prose">
        <div class="sec-h"><h2>${esc(h2)}</h2></div>${html}
      </section>`).join('\n      ')}
    </article>
    <section class="more">
      <div class="sec-h"><h2>Anju to try</h2></div>
      <div class="cards">${g.foods.map(foodCard).join('')}</div>
    </section>
    <section class="more">
      <div class="sec-h"><h2>More guides</h2></div>
      <ul class="mlist">${GUIDES.filter(x=>x.slug !== g.slug).map(x=>guideRow(x.slug)).join('')}</ul>
    </section>`;
    const article = {'@context':'https://schema.org', '@type':'Article', headline:cap(g.h1), description:g.desc, image:[image],
      datePublished:PUBLISHED, dateModified:'@@MODISO@@', author:org, publisher:{...org, logo:{'@type':'ImageObject', url:SITE + '/apple-touch-icon.png'}},
      mainEntityOfPage:SITE + url, inLanguage:'en'};
    pages.push({url, html:page({url, title:g.title, desc:g.desc, image, section:g.slug, body, jsonld:[article, c.list]})});
  }
  return pages;
}
