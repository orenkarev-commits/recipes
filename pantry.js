/* Maps a written ingredient line to shopping items. First match per line wins, so specific names come first. */
const AISLES=["Vegetables & herbs","Meat & fish","Dairy & eggs","Pasta, rice & bread","Sauces & bottles","Spices & dry goods","Other"];
const RULES=[
  // [name, aisle, pattern, alsoMatch(optional)]
  ["spring onions",0,/spring onion|scallion|green onion/],["chives",0,/chive/],["shallots",0,/shallot/],
  ["onion powder",5,/onion powder/],["onion",0,/onion/],
  ["garlic powder",5,/garlic (powder|salt|flake)/],["garlic",0,/garlic/],["ginger",0,/ginger/],
  ["chilli flakes",5,/chill?i flakes?|red pepper flakes|dried chil|gochugaru/],["chilli paste",4,/bean paste|douban|chill?i (paste|oil|sauce)|hot sauce|gochujang/],
  ["fresh chilli",0,/chill?i/],
  ["tomato paste",4,/tomato (paste|pur[ée]e)/],["tomato sauce",4,/tomato sauce/],["cherry tomatoes",0,/(cherry|baby) tomato/],["tomatoes",0,/tomato/],
  ["aubergine",0,/aubergine|eggplant/],["potato starch",5,/potato starch/],["potatoes",0,/potato/],["carrot",0,/carrot/],["celery",0,/celery/],["leek",0,/leek/],
  ["cucumber",0,/cucumber/],["bean sprouts",0,/bean ?sprout/],["mushrooms",0,/mushroom(?! seasoning)|enoki/],["bok choy",0,/bok choy|choy/],
  ["orange",0,/orange/],["lemon",0,/lemon/],["basil",0,/basil/],["parsley",0,/parsley/],["coriander seeds",5,/coriander seed/],["coriander",0,/coriander|cilantro/],
  ["thyme",0,/thyme/],["rosemary",0,/rosemary/],["kimchi",0,/kimchi/],["pickled greens",4,/pickled/],
  ["stock",4,/stock|broth|bouillon|dashi/],
  ["squid",1,/squid/],["white fish",1,/tilapia|white fish|fish fillet/],["spinach",0,/spinach/],["Chinese broccoli",0,/broccoli/],["daikon",0,/daikon/],
  ["ketchup",4,/ketchup/],["shacha sauce",4,/shacha/],["cooking spray",4,/cooking spray/],["star anise",5,/star anise/],["baking soda",5,/baking soda/],
  ["shrimp",1,/shrimp|prawn/],["salmon",1,/salmon/],["chicken",1,/chicken|pullet/],["beef",1,/beef|ground meat/],
  ["pork",1,/pork/],["pancetta",1,/pancetta|bacon/],
  ["tofu",2,/tofu(?!.*curd)/],["furu",4,/furu|bean curd/],["soy milk",2,/soy milk/],
  ["coconut soda",4,/coconut/],["butter",2,/butter\b/],["parmesan",2,/parmesan|parmigiano/],["mozzarella",2,/mozzarella/],["cheese",2,/cheese|cheddar/],
  ["milk",2,/\bmilk\b/],["eggs",2,/\beggs?\b(?!.*noodle)/],
  ["noodles",3,/noodle|ramen/],["orzo",3,/orzo/],["pasta",3,/linguine|spaghetti|pasta|macaroni/],["breadcrumbs",3,/bread ?crumb|panko/],["bread",3,/bread/],["rice",3,/\brice\b(?!.*(wine|vinegar))/],
  ["oyster sauce",4,/oyster sauce/],["fish sauce",4,/fish sauce/],["soy sauce",4,/soy sauce|tamari|kecap/],["sesame oil",4,/sesame oil/],["sesame seeds",5,/sesame/],
  ["cooking wine",4,/shaoxing|\bsake\b|mirin|rice wine(?! vinegar)|cooking wine/],["vinegar",4,/vinegar/],["wine",4,/wine/],
  ["honey",4,/honey/],["agave or maple syrup",4,/agave|maple/],["miso / doenjang",4,/miso|doenjang/],["caramel sauce",4,/caramel/],
  ["sugar",5,/sugar/],["starch",5,/starch/],["flour",5,/flour/],["baking powder",5,/baking powder/],
  ["salt",5,/salt/],["pepper",5,/peppercorn|(black|white|ground) pepper|\bpepper\b/],["oil",4,/\boil\b/],["water",6,/\bwater\b/],
  ["five-spice",5,/five.spice/],["turmeric",5,/turmeric/],["curry powder",5,/curry/],["paprika",5,/paprika/],["cumin",5,/cumin/],
  ["baharat",5,/baharat/],["fennel seeds",5,/fennel/],["cinnamon",5,/cinnamon/],["bay leaves",5,/bay lea/],["Chinese herb packet",5,/herb packet/],
  ["dried herbs",5,/oregano|italian season/],["MSG",5,/\bmsg\b/],["food colouring",5,/colouring/],
];
const STAPLES=new Set(["salt","pepper","oil","water"]);
const AISLE_OF=Object.fromEntries(RULES.map(r=>[r[0],r[1]]));

function itemsIn(line){
  const t=line.toLowerCase().replace(/\([^)]*\)/g,' ').trim();
  if(/^optional/.test(t))return[];
  const hit=RULES.find(r=>r[2].test(t));
  if(!hit)return[];
  const out=[hit[0]];
  if(/salt.*pepper/.test(t))out.push('salt','pepper');
  return[...new Set(out)];
}
function recipeItems(lines){return[...new Set(lines.flatMap(itemsIn))]}

/* Rank recipes by how much of what they need is on hand. */
function matchRecipes(names,have){
  const owned=new Set(have);
  return names.filter(n=>ING[n]).map(n=>{
    const need=recipeItems(ING[n]).filter(i=>!STAPLES.has(i));
    const got=need.filter(i=>owned.has(i)),missing=need.filter(i=>!owned.has(i));
    return{n,got,missing,score:need.length?got.length/need.length:0};
  }).filter(m=>m.got.length).sort((a,b)=>b.score-a.score||a.missing.length-b.missing.length);
}

/* Recipes with no readable list match only on what their title and description name. */
function matchTitles(recipes,have){
  const owned=new Set(have);
  return recipes.filter(r=>!ING[r.n]).map(r=>{
    const t=(r.n+' '+r.d).toLowerCase();
    return{n:r.n,got:RULES.filter(x=>x[2].test(t)&&owned.has(x[0])).map(x=>x[0])};
  }).filter(m=>m.got.length);
}

/* One entry per item, keeping each recipe's own quantity line. */
function groceryList(names){
  const map=new Map(),unknown=[],noList=[];
  for(const n of names){
    if(!ING[n]){noList.push(n);continue}
    for(const line of ING[n]){
      const found=itemsIn(line);
      if(!found.length){unknown.push(`${line} (${n})`);continue}
      for(const i of found){
        if(i==='water')continue;
        if(!map.has(i))map.set(i,[]);
        map.get(i).push(`${line} (${n})`);
      }
    }
  }
  return{items:[...map].map(([name,from])=>({name,aisle:AISLE_OF[name],from})).sort((a,b)=>a.aisle-b.aisle||a.name.localeCompare(b.name)),unknown,noList};
}
if(typeof module!=='undefined')module.exports={RULES,STAPLES,itemsIn,recipeItems,matchRecipes,matchTitles,groceryList};
