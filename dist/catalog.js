// Each crop is measured on the 800 × 600 shelf reference. Prices in INR are illustrative.
const shelves = [
  {id:7, name:"Front display", side:-1, bay:0, items:[
    ['Steel pan','Cookware',395,[76,8,193,126],'Deep round steel pan with side handles for cooking and serving.'],
    ['SmartFingers Comfort wet grinder','Appliances',3490,[341,253,465,376],'A compact tabletop wet grinder with a batter dispenser.'],
    ['Stove pan support','Cookware',190,[347,448,472,578],'Square pan support for gas stoves. Match the dimensions to your burner before purchase.']
  ]},
  {id:19,name:"Mixer counter",side:1,bay:0,items:[
    ['Preethi Xpro Duo mixer grinder','Appliances',4650,[323,217,548,450],'Navy mixer with a rotary control, a tall steel jar and a smaller chutney jar.'],
    ['Suguna 2 L tabletop wet grinder','Appliances',5490,[517,186,687,362],'A tabletop wet grinder for preparing fresh idli and dosa batter.'],
    ['Curryleaf Essential pressure cooker','Cookware',1850,[188,298,365,456],'A pressure cooker with a long black handle for cooking rice, dal and vegetables.']
  ]},
  {id:4,name:"Grinders & cookware",side:-1,bay:1,items:[
    ['Maroon wet grinder','Appliances',4790,[382,240,567,368],'A tabletop grinder with a steel drum and a deep maroon base for wet grinding rice and dal.'],
    ['Paniyaram pan','Cookware',420,[321,63,466,199],'A round mould with individual wells for making sweet or savoury kuzhi paniyaram.'],
    ['Pink wet grinder','Appliances',4890,[475,104,675,216],'Bright pink motor housing and a polished steel drum for everyday batter preparation.'],
    ['Blue wet grinder','Appliances',4790,[562,238,772,371],'A steel drum on a blue tabletop base for grinding soaked grains.'],
    ['Steel saucepan','Cookware',390,[377,437,507,522],'A small saucepan with a long black handle for boiling milk or making chai.'],
    ['Steel kadai','Cookware',620,[609,419,749,523],'A polished kadai with two loop handles for sautéing vegetables and cooking curries.'],
    ['Maruthi steel canister','Kitchen storage',365,[122,246,256,368],'Cylindrical steel storage for dry pantry ingredients.']
  ]},
  {id:9,name:"Pots & tools",side:-1,bay:2,items:[
    ['Steel storage drum','Kitchen storage',890,[308,0,460,135],'A tall, textured steel container for storing rice, grains and other dry staples.'],
    ['Hand-crank coconut scraper','Utensils',295,[408,239,538,352],'A red countertop coconut scraper with a side crank, toothed disc and suction lever.'],
    ['LAANA steel handi','Cookware',499,[588,225,716,361],'A rounded vessel with a wide rim for cooking and serving.'],
    ['Mesh strainer','Utensils',125,[116,410,254,566],'A fine mesh insert with a coloured rim for straining liquids.'],
    ['Deluxe copper-bottom pot','Cookware',735,[652,166,800,279],'A polished, round-bodied vessel with a copper-coloured base.']
  ]},
  {id:3,name:"Kitchen essentials",side:-1,bay:3,items:[
    ['Mesh food cover','Kitchen storage',165,[451,225,647,392],'A light domed cover with a top loop to protect food on the table.'],
    ['Round containers','Kitchen storage',240,[348,216,471,360],'Colourful, stackable containers for snacks and small ingredients.'],
    ['Chopping board','Utensils',210,[223,222,333,364],'A compact board for everyday vegetable prep.'],
    ['Lunch box','Kitchen storage',235,[337,104,463,198],'A rectangular container with a fitted lid for packing a meal.']
  ]},
  {id:12,name:"Steel & serveware",side:1,bay:1,items:[
    ['Steel cooking pot','Utensils',740,[402,169,468,227],'A lidded steel pot with a raised loop on the lid and two black side grips.'],
    ['Dish rack','Kitchen storage',1450,[139,283,332,460],'A multi-level steel organiser for plates, bowls and cutlery.'],
    ['Lakshmi electric kettle','Appliances',1250,[552,239,613,296],'A countertop electric kettle for heating water for tea and coffee.'],
    ['Steel tumblers','Utensils',310,[344,245,452,298],'Rounded steel drinking cups with a polished finish.'],
    ['Box grater','Utensils',180,[132,85,169,154],'A handheld grater for vegetables and cheese.'],
    ['Steel stockpot','Cookware',1140,[374,298,470,363],'A lidded cooking vessel for soups and larger portions.']
  ]},
  {id:11,name:"Bottles & canisters",side:1,bay:2,items:[
    ['Gold water bottle','Utensils',440,[90,204,132,296],'A slim reusable drinking bottle with a gold finish and screw cap.'],
    ['Steel dabba','Kitchen storage',260,[238,237,310,294],'A small round steel container for keeping spices or snacks.'],
    ['Copper water pot','Utensils',1890,[546,227,614,302],'A copper-toned water vessel with a wide base and narrow neck.'],
    ['Tall canister','Kitchen storage',520,[218,139,286,207],'A tall steel pantry container with a fitted lid.'],
    ['Steel serving jug','Utensils',330,[173,344,227,398],'A small stainless steel jug for serving drinks.']
  ]},
  {id:146,name:"Home appliances",side:1,bay:3,items:[
    ['Prestige induction cooktop','Appliances',2490,[178,145,251,224],'A portable countertop hob for induction-compatible cookware.'],
    ['Samsonic all-purpose fan','Appliances',1690,[525,25,645,92],'A compact fan for a table or kitchen counter.'],
    ['Crompton ACGEI-RD dry iron','Appliances',795,[534,151,592,195],'A compact electric iron for everyday clothes.'],
    ['Cello Easystyle flask','Kitchen storage',670,[628,216,712,296],'A stainless steel vacuum flask with a removable cup cap.'],
    ['Steel lunch box','Kitchen storage',490,[513,304,599,363],'A rectangular steel container with side clips for packed lunches.']
  ]}
];
// Photo-matched additions use the original item order so saved carts remain valid.
shelves.find(s=>s.id===7).items.push(
  ["Slotted turner","Utensils",175,[37,0,104,181],"A steel turner with long slots and a hanging loop."],
  ["Soup ladle","Utensils",165,[96,6,176,117],"A deep round ladle with a curved steel handle."],
  ["Perforated skimmer","Utensils",185,[215,37,286,205],"A round perforated spoon for lifting food out of oil or hot water."],
  ["Kitchen tongs","Utensils",155,[288,35,359,223],"A folded steel grip with a pair of scalloped tips."],
  ["Tea filter","Utensils",90,[103,413,237,553],"A small fine-mesh tea strainer with a wire handle."],
  ["Ring pan stand","Cookware",150,[217,405,355,582],"A round enamel pan support with four inward-facing rests."],
  ["Steel measuring cups","Utensils",275,[355,82,466,163],"Nested measuring cups with squared loop handles."],
  ["Wire jali spoon","Utensils",195,[0,107,83,224],"A shallow wire basket with a long handle for draining fried snacks."]
);
shelves.find(s=>s.id===19).items.push(
  ["Wet grinder drum","Appliances",1575,[296,425,457,600],"A detachable steel drum with a central spindle and paired grinding stones."],
  ["Glass-top gas stove","Appliances",3950,[474,434,759,580],"A black glass hob with three separate burner rings and front knobs."],
  ["Juicer blender","Appliances",2100,[354,100,432,212],"A tall ribbed blending jug on a compact motor base with a removable lid."],
  ["Welcome wall and table fan","Appliances",1895,[331,562,507,797],"A compact three-blade fan with a white grille and blue controls."],
  ["Cooking pot set","Cookware",1325,[72,318,174,405],"A pair of flared vessels in graduated sizes for cooking and serving."]
);
shelves.find(s=>s.id===4).items.push(
  ["Two-burner gas stove","Appliances",2890,[0,413,359,555],"A tabletop stove with two brass-coloured burner rings, pan rests and separate front controls."],
  ["Dosa tawa","Cookware",545,[304,165,480,309],"A broad, shallow black tawa for dosa and chapati."],
  ["Mini frying pan","Cookware",435,[108,401,268,482],"A small dark frying pan with sloping sides and a long handle."],
  ["Hammered steel container","Kitchen storage",695,[117,97,246,229],"A dimpled steel canister with a rolled edge and a fitted lid."],
  ["Aluminium mixing bowl","Utensils",275,[491,391,641,510],"A light-coloured mixing bowl with a deep tapered body and wide lip."],
  ["Flat serving plate","Utensils",220,[703,436,800,531],"A shallow steel plate with a raised, polished edge."],
  ["Milk saucepan","Cookware",585,[12,382,160,462],"A deep milk pan with a pouring rim and a long insulated handle."]
);
shelves.find(s=>s.id===9).items.push(
  ["Citrus press","Utensils",245,[459,357,550,537],"A hinged lemon squeezer with long handles and a perforated cup."],
  ["Curd churner","Utensils",95,[192,472,400,600],"A hand churner with a star-shaped paddle for whisking curd."],
  ["Vegetable peeler","Utensils",115,[288,458,371,580],"A Y-shaped peeler with a horizontal blade and a moulded grip."],
  ["Striped water pot","Utensils",1195,[180,183,312,392],"A wide steel water vessel with satin bands around its body."],
  ["Copper-base uruli","Cookware",935,[608,0,799,121],"A low round cooking vessel with a copper-coloured base and two loop handles."],
  ["Oil dispenser","Utensils",365,[323,409,422,532],"A slim lidded dispenser with a narrow bent spout for pouring oil."],
  ["Vegetable knife","Utensils",165,[202,423,354,598],"A compact kitchen knife with a tapered blade and a bright handle."],
  ["Bottle brush","Utensils",115,[124,117,235,314],"A long brush with a rounded head and two-tone handle."],
  ["LAANA steel water kudam","Utensils",985,[302,208,438,362],"A rounded water pot with a flared neck and a pair of raised shoulder rings."]
);
shelves.find(s=>s.id===3).items.push(
  ["Scrub pad set","Utensils",85,[525,355,603,441],"A stack of coloured cleaning pads with a textured scouring surface."],
  ["Flip-top snack box","Kitchen storage",210,[544,36,681,205],"A rectangular blue-grey lunch container with a recessed front catch."],
  ["Steel flour sieve","Utensils",245,[39,352,210,466],"A wide steel ring fitted with a flat, fine mesh for sifting flour."],
  ["Compartment spice box","Kitchen storage",325,[346,287,470,356],"Small removable cups in a round tray with a bright green lid."],
  ["Kitchen scrub brush","Utensils",110,[428,472,534,594],"A palm brush with a rounded top grip and short bristles."],
  ["Rectangular serving tray","Utensils",390,[356,374,572,488],"A rectangular steel tray with folded corners and a raised rim."],
  ["Dry food jar","Kitchen storage",145,[104,197,237,305],"A small translucent storage jar with a coloured screw lid."]
);
shelves.find(s=>s.id===12).items.push(
  ["Tea pot","Utensils",745,[360,181,412,228],"A rounded steel teapot with a curved spout, black knob and loop handle."],
  ["Tea strainer","Utensils",110,[60,73,114,149],"A fine mesh strainer with a yellow rim, handle and resting tab."],
  ["Flat hand grater","Utensils",150,[157,75,187,137],"A flat steel grating surface inside a coloured frame with a hanging eye."],
  ["Steel water mug","Utensils",265,[623,140,699,230],"A deep steel mug with an open handle and a flared lip."],
  ["Tiered tiffin carrier","Kitchen storage",925,[321,405,390,497],"Three stacked steel food containers held together by a hinged carrying frame."],
  ["Steel casserole","Cookware",965,[389,302,474,369],"A wide insulated serving dish with a fitted lid and short side grips."],
  ["Plate stand","Kitchen storage",485,[132,382,311,456],"A wire stand with upright slots for drying dinner plates."]
);
shelves.find(s=>s.id===11).items.push(
  ["Ombre sports bottle","Utensils",475,[286,229,323,319],"A pink-to-blue gradient bottle with a push-button cap and carry loop."],
  ["Vacuum flask with cup","Utensils",785,[418,227,481,329],"A brushed flask with a tapered shoulder and an inverted drinking cup."],
  ["Cobalt travel bottle","Utensils",395,[45,210,100,302],"A blue metallic drinking bottle with a slim neck and silver screw cap."],
  ["Mixer jar","Appliances",695,[470,348,568,447],"A tapered steel mixer jar with a curved blue handle and domed cover."],
  ["Chutney jar","Appliances",420,[279,327,337,436],"A short mixer jar with a side grip and a removable lid."],
  ["Copper storage vessel","Kitchen storage",2390,[548,220,601,304],"A tapered copper vessel with rounded shoulders, a flared neck and a removable cover."],
  ["Steel bucket","Utensils",765,[190,77,242,140],"A flared steel bucket with a swing handle and a rolled rim."],
  ["Filter coffee set","Utensils",230,[186,339,288,400],"A flared steel tumbler with a shallow davara for South Indian filter coffee."],
  ["Chutney bowls","Utensils",270,[366,246,457,298],"Small nesting bowls with flared edges for accompaniments."]
);
shelves.find(s=>s.id===146).items.push(
  ["Square iron tawa","Cookware",695,[108,145,200,292],"A flat square griddle with a short loop handle and a wooden spatula."],
  ["USHA steam iron","Appliances",1350,[269,234,375,301],"A pointed soleplate, translucent reservoir, rotary dial and a spray button."],
  ["Vivo Micro Line hot pot","Kitchen storage",695,[418,333,507,418],"A covered green-and-white serving container with a steel inner bowl."],
  ["Round clip tiffin","Kitchen storage",490,[282,412,342,487],"A round steel lunch container with locking side clips."],
  ["Compartment plate","Utensils",295,[390,480,510,601],"A rectangular steel meal plate with separate recesses for side dishes."],
  ["Ceiling fan","Appliances",2190,[610,0,783,120],"A brown three-blade fan with a suspended motor and tapered ceiling canopy."],
  ["Milton flask with strap","Kitchen storage",895,[369,288,430,394],"A narrow insulated flask with a cup cap and a dark shoulder strap."]
);
