/** Which words of the frequency list should come sooner or later than their frequency says. */
const words = (list: string): ReadonlySet<string> => new Set(list.trim().split(/\s+/));

/**
 * Everyday words that written texts use less than conversation does ("breakfast" is number 900 of
 * the frequency list). They are mixed in from the very beginning.
 */
export const EARLY = words(`
  drink cook sleep door street teacher lesson homework exam classroom university grade airport ticket luggage passport hotel bus flight map doctor
  medicine hospital headache temperature breakfast lunch dinner restaurant meal weather rain snow sun happy beautiful difficult cheap expensive healthy
  dangerous interesting usually especially technology teach air news space instead address save listen wrong foot check pick animal arrive century
  similar fight fine wife sport prepare voice piece finish fire police poor laugh arm heart bank article fast foreign surprise pretty drop miss art
  everyone forget page worry summer opinion park key inside nature myself plant paint necessary evening catch son simple bed hit yesterday size station
  fail player alone wall series success tomorrow race window tree college holiday mark church machine season floor wide anyone club below movie sorry
  introduce ready marry card quickly interview capital popular television serious pull red husband modern yourself village brother trip fish promise
  energy trouble touch middle bar deep clean fill star match seat throw normal blue box huge message cold push quarter baby sing fly hot bill dog oil
  dress guess fun science hair exercise useful dark imagine earn daughter post newspaper clock everybody weekend mine green song ring dead afternoon
  prefer clothes screen dance sister dream easily garden weight conversation somebody magazine sea welcome smile favourite rich wind famous warm safe
  invite correct telephone copy advice glass radio ride heavy title chair video collect straight wonderful flat farm band pair ship double leg sentence
  print nobody speed perfect slow dry horse excited taxi pain mistake cool south library excellent camp lift email river photograph artist corner quick
  driver ball cry north photo transport island football left neighbour traffic smoke busy funny bottom mountain hide bag repeat plane bird burn earth
  topic beach flower boat fan kitchen twice fresh quiet nurse somewhere jump winter tired spring pool cash strange accident impossible afraid wash actor
  glad opposite hate egg concert comfortable pack wine camera swim theatre cycle coffee museum visitor dear tonight fashion danger hurt gift guest
  bedroom climb mouth noise square gold skin wood shoe hall relax tourist cup finger wake bright slowly tie forest factory west friendly bridge ice rent
  farmer desk wild empty tea lovely soft celebrate shoulder bottle ourselves journey dad careful fruit terrible fat ear shout hill cat kiss weak thin
  plate steal sad circle sick joke sky ill mobile everywhere east hat shut sweet tall milk smell angry lake hi yellow habit grey plastic boss coat
  pocket lucky meat king repair borrow dish abroad shirt chip winner brown excuse tennis mouse neck spell bike wheel toy storm prize silver uniform beer
  mood nervous wet cloud nose mum pub furniture cake singer grass invitation mirror awful vegetable knee sugar pink loud jacket dirty bread crazy boot
  button bowl bath apologise lend translate pen chicken teenager shower cousin stupid sand cap cream skirt salt brush fantastic orange throat pig chat
  cow cheese guitar piano ski menu moon grandmother chocolate potato stomach knife castle hurry uncle rice comedy sheep tooth grammar verb bin belt
  shelf pot tail flag stamp envelope carpet bell silly horrible tent coin printer slice wooden magic adventure ocean cancel twin luck gate passenger
  discount complain afford remind pupil essay poem entrance helpful weekly paragraph dialogue neighbourhood stranger festival gallery accommodation
  advertisement unusual honest pregnant monthly quietly romantic journalist lawyer musician champion smart upset roof summary tip airline
`);

/**
 * Words of little use for the exam (specialist, formal or grim). They stay in the dictionary, but
 * lessons offer them only after everything else.
 */
export const LATE = words(`
  billion trillion quadrillion within concern rate base involve policy individual economic approach charge claim regard range fund upon relate thus
  stock establish seek investment relation advance associate instance committee trial administration conduct executive appeal federal decline grant
  sector chief extent emerge reform circumstance mass scheme engage investigation commit consideration revenue conclude invest proceed manufacture
  objective oppose bind affair civil troop corporate asset bond provision wed notion latter impose yield legislation variable prior merely self prime
  forth implication presidential convention retain premise derive acquisition respectively representation undertake retail framework enterprise governor
  welfare hence perceive underlie incorporate ratio strain bid stem intervention vice subsequent cite shareholder attribute entitle formation advocate
  establishment mount constitute clinical segment venture compound incentive counsel deficit personnel expenditure scholar stake chamber abortion whilst
  constraint scope allege mere amendment sanction narrative liability implementation cluster vessel transportation comprise institutional
`);
