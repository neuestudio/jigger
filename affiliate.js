/* 쿠팡 파트너스 제휴 링크: 상품을 추가하거나 바꿀 때는 이 파일만 고치면 돼요.
   - items: 파트너스에서 만든 단축 URL. url이 빈 항목은 사이트에 표시되지 않아요.
   - toolsFor: 레시피마다 어떤 도구를 보여줄지 정해요 (기법·글라스 정보 사용).
   메인 페이지(index.html)와 검색용 페이지(scripts/build.mjs)가 함께 읽어요. */
window.AFFILIATE = {
  disclosure: '이 페이지는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.',
  items: {
    jigger:      {name: '지거',          desc: '재료를 정확히 계량해요',          url: 'https://link.coupang.com/a/hth22mLbi0'},
    shaker:      {name: '칵테일 셰이커', desc: '셰이크 기법에 필요해요',          url: 'https://link.coupang.com/a/hth41HoCTQ'},
    mixingGlass: {name: '믹싱 글라스',   desc: '스터 기법으로 저을 때 필요해요',  url: 'https://link.coupang.com/a/hth7VULBoy'}
  },
  /* 매거진 상품 카드의 '쿠팡에서 보기' 버튼. url을 채운 상품만 버튼이 보여요 (scripts/magazine.mjs의 pk()가 써요). */
  shop: {
    burrata:     {name: '부라타 치즈',          url: ''},
    ricotta:     {name: '리코타 치즈',          url: ''},
    brie:        {name: '브리 치즈',            url: ''},
    camembert:   {name: '까망베르 치즈',        url: ''},
    gouda:       {name: '고다 치즈',            url: ''},
    cheddar:     {name: '숙성 체다 치즈',       url: ''},
    grana:       {name: '그라나 파다노',        url: ''},
    gorgonzola:  {name: '고르곤졸라 돌체',      url: ''},
    prosciutto:  {name: '프로슈토 크루도',      url: ''},
    jamon:       {name: '하몽 세라노 슬라이스', url: ''},
    salami:      {name: '밀라노 살라미',        url: ''},
    chorizo:     {name: '초리소 슬라이스',      url: ''},
    coppa:       {name: '코파',                 url: ''},
    pepperoni:   {name: '페퍼로니',             url: ''},
    crackers:    {name: '치즈용 크래커',        url: ''},
    figjam:      {name: '무화과잼',             url: ''},
    nuts:        {name: '무염 믹스넛',          url: ''},
    olives:      {name: '그린 올리브',          url: ''},
    board:       {name: '원목 서빙 보드',       url: ''},
    flute:       {name: '샴페인 플루트 잔',     url: 'https://link.coupang.com/a/jESaf7Rd6W'},
    rocks:       {name: '올드 패션드 잔',       url: ''},
    highball:    {name: '하이볼 잔',            url: ''},
    stopper:     {name: '샴페인 스토퍼',        url: 'https://link.coupang.com/a/jER8p4qX4m'},
    mulledkit:   {name: '뱅쇼 재료 세트',       url: 'https://link.coupang.com/a/jEUaHh2AXA'},
    heatmug:     {name: '내열유리 머그',        url: 'https://link.coupang.com/a/jEUhHnsu9k'},
    martini:     {name: '마티니 잔',            url: 'https://link.coupang.com/a/jEUiUWJt8e'},
    grenadine:   {name: '그레나딘 시럽',        url: 'https://link.coupang.com/a/jEUlqS2FxI'},
    mokapot:     {name: '모카포트',             url: 'https://link.coupang.com/a/jGvBt3h6uO'},
    /* 레시피 페이지 '필요한 도구'에 자동으로 붙는 잔 · 재료 · 도구 (toolsFor가 써요). url을 채우면 해당 레시피에 바로 보여요. */
    coupe:       {name: '쿠프 잔',              url: ''},
    limejuice:   {name: '라임 주스',            url: ''},
    lemonjuice:  {name: '레몬즙',               url: ''},
    syrup:       {name: '심플 시럽',            url: ''},
    sweetsour:   {name: '스위트 앤 사워 믹스',  url: ''},
    gingerbeer:  {name: '진저비어',             url: ''},
    tonic:       {name: '토닉워터',             url: ''},
    barspoon:    {name: '바 스푼',              url: ''},
    muddler:     {name: '머들러',               url: ''},
    blender:     {name: '블렌더',               url: ''},
    icemold:     {name: '큰 얼음 틀',           url: ''}
  },
  /* 잔 · 재료 · 기법별로 붙일 shop 키와 한 줄 설명 */
  glassTools: {
    martini:  ['martini', '칵테일을 담는 역삼각형 잔이에요'],
    coupe:    ['coupe', '셰이크 칵테일을 담는 둥근 잔이에요'],
    rocks:    ['rocks', '얼음과 함께 마시는 낮은 잔이에요'],
    highball: ['highball', '탄산을 길게 채우는 잔이에요'],
    collins:  ['highball', '탄산을 길게 채우는 잔이에요'],
    flute:    ['flute', '기포가 오래가는 가늘고 긴 잔이에요'],
    hotmug:   ['heatmug', '뜨거운 음료도 안심하고 담아요']
  },
  ingTools: [
    ['라임주스', 'limejuice', '생라임 대신 바로 쓰기 편해요'],
    ['레몬주스', 'lemonjuice', '생레몬 대신 바로 쓰기 편해요'],
    ['심플 시럽', 'syrup', '설탕 대신 잘 녹는 단맛을 내요'],
    ['그레나딘', 'grenadine', '붉은색과 달콤한 맛을 내요'],
    ['스위트 앤 사워', 'sweetsour', '새콤달콤한 맛을 한 번에 내요'],
    ['진저비어', 'gingerbeer', '생강 향이 진한 탄산음료예요'],
    ['토닉워터', 'tonic', '쌉쌀한 탄산음료예요']
  ],
  toolsFor: function (r) {
    var ids = ['jigger'];
    if (r.method.indexOf('셰이크') >= 0) ids.push('shaker');
    if (r.method.indexOf('스터') >= 0) ids.push('mixingGlass');
    var items = this.items, shop = this.shop, out = [], seen = {};
    ids.forEach(function (id) { var x = items[id]; if (x && x.url) out.push(x); });
    function add(key, desc) {
      var x = shop[key]; if (!x || !x.url || seen[key]) return;
      seen[key] = 1; out.push({name: x.name, desc: desc, url: x.url});
    }
    if (r.method.indexOf('스터') >= 0 || r.method.indexOf('빌드') >= 0) add('barspoon', '재료를 섞고 층을 쌓을 때 써요');
    if (r.method.indexOf('블렌드') >= 0) add('blender', '얼음과 함께 곱게 갈아요');
    var names = r.ing.map(function (i) { return i[0]; }).join(' ');
    if (names.indexOf('민트') >= 0) add('muddler', '민트 잎을 눌러 향을 내요');
    var g = this.glassTools[r.glass]; if (g) add(g[0], g[1]);
    if (r.glass === 'rocks') add('icemold', '천천히 녹는 큰 얼음을 만들어요');
    this.ingTools.forEach(function (t) { if (names.indexOf(t[0]) >= 0) add(t[1], t[2]); });
    return out;
  }
};
