// One semantic assignment for HTML stories, static fallbacks, and exported video.
export const STORY_DUCKS=Object.freeze({
  intro:'040',          // Winter hat, phone and calendar: opening the year.
  messages:'003',       // Messages on a phone.
  comparison:'016',     // Duck presenting at a board.
  'main-chat':'011',    // Two ducks talking on a phone.
  night:'034',          // A quiet late-night cup.
  reactions:'029',      // A coat full of hearts and reaction icons.
  days:'058',           // Staying charged and connected.
  people:'042',         // A list of contacts with duck avatars.
  'chat-streak':'070',  // Two ducks and a continuous exchange of messages.
  calls:'014',          // Telephone receiver.
  voice:'012',          // Recorded conversation and microphones.
  'voice-record':'041',// A solo microphone performance.
  media:'007',          // A collection of stickers and expressions.
  'circle-time':'017', // A duck in a video-call frame.
  hour:'071',           // A duck looking at a clock.
  weekday:'028',        // Calendar.
  months:'019',         // Activity chart.
  words:'083',          // Searching through words and hashtags.
  forwards:'079',       // Paper airplane.
  edited:'063',         // Editing a picture on an easel.
  'text-volume':'082', // Reading a book.
  final:'088'           // Celebration.
});

export const APP_DUCKS=Object.freeze({landing:'009',processing:'024',identity:'018',yearPicker:'035',card:STORY_DUCKS.final});

export function assignStoryDucks(scenes){
  const used=new Set();
  return scenes.map(scene=>{
    const duck=STORY_DUCKS[scene.key];
    if(!duck)throw Error(`Не выбрана утка для сторис ${scene.key}`);
    if(used.has(duck))throw Error(`Утка ${duck} повторяется в итогах`);
    used.add(duck);return{...scene,duck};
  });
}
