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
    mokapot:     {name: '모카포트',             url: 'https://link.coupang.com/a/jGvBt3h6uO'}
  },
  toolsFor: function (r) {
    var ids = ['jigger'];
    if (r.method.indexOf('셰이크') >= 0) ids.push('shaker');
    if (r.method.indexOf('스터') >= 0) ids.push('mixingGlass');
    var items = this.items;
    return ids.map(function (id) { return items[id]; }).filter(function (x) { return x && x.url; });
  }
};
