/** Invented names. Any match with a real person is a coincidence. */
export const FEMALE = ["Margery", "Doreen", "Sheila", "Beryl", "Maureen", "Iris", "Hilda", "Rita", "Jean", "Dorothy", "Edna", "Brenda", "Sylvia", "Norma", "Eileen", "Audrey", "Pamela", "Joyce", "Vera", "Gwen", "Muriel", "Thelma", "Kathleen", "Winifred", "Patricia", "Elsie", "Agnes", "Rosemary", "Barbara", "Marjorie", "Zofia", "Parveen", "Gurpreet", "Olive", "Constance", "Valerie", "Nora", "Ivy", "Lilian", "Shanta"];
export const MALE = ["Kenneth", "Derek", "Ronald", "Raymond", "Stanley", "Gordon", "Roy", "Dennis", "Norman", "Frank", "Leslie", "Harold", "Arthur", "Clifford", "Bernard", "Trevor", "Malcolm", "Geoffrey", "Alan", "Reginald", "Cyril", "Ernest", "Walter", "Douglas", "Albert", "Maurice", "Eric", "Gerald", "Donald", "Percy", "Tadeusz", "Mohammed", "Harjit", "Desmond", "Horace", "Vincent", "Leonard", "Cecil", "Winston", "Rajesh"];
export const SURNAMES = ["Allsopp", "Bagshaw", "Barrowcliffe", "Bembridge", "Birchall", "Blackwall", "Bostock", "Bradbury", "Brailsford", "Bramwell", "Buxworth", "Calladine", "Cawthorne", "Chadbourne", "Clewes", "Coupland", "Cresswell", "Cutts", "Dakin", "Dalewood", "Eyre", "Fearnehough", "Fletcher", "Froggatt", "Gaunt", "Goodhind", "Gratton", "Hallam", "Hardstaff", "Heathcote", "Hibbert", "Hollingworth", "Holmewood", "Hulme", "Kapoor", "Kowalczyk", "Lomas", "Longden", "Marples", "Mellor", "Millward", "Morten", "Nadin", "Naylorson", "Oldknow", "Ollerenshaw", "Outram", "Palfreyman", "Peat", "Plant", "Pursglove", "Redfern", "Renshaw", "Roe", "Sandhu", "Sellors", "Shacklock", "Shimwell", "Slack", "Spendlove", "Staley", "Stoppard", "Swindell", "Taggart", "Thorpe", "Tomlinson", "Turnock", "Twigg", "Unwin", "Vallance", "Wagstaff", "Wain", "Walkerdine", "Wheatcroft", "Wibberley", "Wildgoose", "Winfield", "Wragg", "Yeomans", "Youlgreave", "Hussain", "Joshi", "Okafor", "Bailey-Rowe", "Nowak"];
/** Invented hub staff, by role. The first in each list is who you are signed in as in the demo. */
export const STAFF = {
  Admin: ["Alex Fernley", "Bryony Tate"],
  "Care coordinator": ["Casey Lowther", "Imogen Pryce", "Tom Ashdown", "Nadia Rahman"],
  "Band 6 practitioner": ["Jamie Thornhill", "Priya Venn", "Owen Garside", "Steph Marlowe"],
  "ASC representative": ["Robin Eastcote", "Lena Hartwell", "Marcus Dell"],
  "Shift lead": ["Morgan Reeve"],
  "ASC sourcing": ["Dana Whitlock", "Kieran Moss"],
  "P2 sourcing": ["Charlie Penrose", "Aisha Coleby"],
} as const;
export const REFERRERS: [string, string][] = [["Sam Tully", "Discharge coordinator"], ["Jo Carrick", "Staff nurse"], ["Femi Adeyo", "Discharge coordinator"], ["Ruth Sallow", "Occupational therapist"], ["Kit Barnaby", "Ward sister"], ["Mina Dhillon", "Physiotherapist"], ["Lewis Orme", "Discharge nurse"], ["Tess Wexley", "Staff nurse"]];
