/**
 * A curated emoji set for EmojiPicker: the everyday emoji of each Unicode group, each with a name
 * and search words. It ships with the component, so the picker needs no network. Every emoji here
 * is in Unicode 13 or earlier, so current systems draw all of them.
 *
 * Each line is `emoji name; extra search words`.
 */

export interface EmojiCategory {
  id: 'smileys' | 'people' | 'nature' | 'food' | 'activities' | 'travel' | 'objects' | 'symbols'
  label: string
  emoji: Emoji[]
}

export interface Emoji {
  emoji: string
  name: string
  keywords: string[]
}

const raw: Record<EmojiCategory['id'], { label: string; lines: string }> = {
  smileys: {
    label: 'Smileys',
    lines: `😀 grinning face; smile happy
😃 grinning face with big eyes; smile happy
😄 grinning face with smiling eyes; smile happy laugh
😁 beaming face; grin
😆 grinning squinting face; laugh
😅 grinning face with sweat; relief nervous
🤣 rolling on the floor laughing; lol
😂 face with tears of joy; laugh lol
🙂 slightly smiling face; smile
🙃 upside-down face; silly
😉 winking face; wink
😊 smiling face with smiling eyes; blush
😇 smiling face with halo; angel innocent
🥰 smiling face with hearts; love
😍 smiling face with heart-eyes; love
🤩 star-struck; wow amazing
😘 face blowing a kiss; kiss
😋 face savoring food; yum tasty
😛 face with tongue; playful
😜 winking face with tongue; joke
🤪 zany face; crazy
🤑 money-mouth face; rich
🤗 hugging face; hug thanks
🤭 face with hand over mouth; oops
🤫 shushing face; quiet secret
🤔 thinking face; hmm consider
🤐 zipper-mouth face; secret
🤨 face with raised eyebrow; doubt skeptical
😐 neutral face; meh
😑 expressionless face; blank
😶 face without mouth; speechless
😏 smirking face; smug
😒 unamused face; meh
🙄 face with rolling eyes; eyeroll
😬 grimacing face; awkward
😌 relieved face; calm
😔 pensive face; sad
😪 sleepy face; tired
🤤 drooling face; want
😴 sleeping face; zzz tired
😷 face with medical mask; sick
🤒 face with thermometer; sick ill
🤧 sneezing face; cold sick
🥵 hot face; heat
🥶 cold face; freezing
🥴 woozy face; dizzy
🤯 exploding head; mind blown
🤠 cowboy hat face; yeehaw
🥳 partying face; party celebrate
😎 smiling face with sunglasses; cool
🤓 nerd face; geek
🧐 face with monocle; inspect
😕 confused face; unsure
😟 worried face; concern
🙁 slightly frowning face; sad
😮 face with open mouth; surprised
😯 hushed face; surprised
😲 astonished face; shocked
😳 flushed face; embarrassed
🥺 pleading face; please
😦 frowning face with open mouth; shocked
😨 fearful face; scared
😰 anxious face with sweat; nervous
😥 sad but relieved face; phew
😢 crying face; sad tear
😭 loudly crying face; sob
😱 face screaming in fear; scream
😖 confounded face; frustrated
😣 persevering face; struggle
😞 disappointed face; sad
😓 downcast face with sweat; hard work
😩 weary face; tired
😫 tired face; exhausted
🥱 yawning face; bored tired
😤 face with steam from nose; triumph angry
😡 pouting face; angry rage
😠 angry face; mad
🤬 face with symbols on mouth; swear
💀 skull; dead
👻 ghost; boo
👽 alien; ufo
🤖 robot; bot agent
💩 pile of poo; poop
😺 grinning cat; cat
😻 smiling cat with heart-eyes; cat love`,
  },
  people: {
    label: 'People',
    lines: `👋 waving hand; hello hi bye
🤚 raised back of hand; stop
✋ raised hand; high five stop
🖖 vulcan salute; spock
👌 ok hand; okay perfect
🤌 pinched fingers; italian
🤏 pinching hand; small little
✌️ victory hand; peace
🤞 crossed fingers; luck hope
🤟 love-you gesture; love
🤘 sign of the horns; rock
🤙 call me hand; call
👈 backhand index pointing left; left
👉 backhand index pointing right; right
👆 backhand index pointing up; up
👇 backhand index pointing down; down
☝️ index pointing up; one first
👍 thumbs up; yes like approve +1
👎 thumbs down; no dislike -1
✊ raised fist; power
👊 oncoming fist; punch
👏 clapping hands; applause bravo
🙌 raising hands; hooray celebrate
👐 open hands; open
🤲 palms up together; please
🤝 handshake; deal agree
🙏 folded hands; please thanks pray
✍️ writing hand; write
💅 nail polish; nails
💪 flexed biceps; strong
🧠 brain; smart think
👀 eyes; look watch see
👁️ eye; see
👶 baby; child
🧒 child; kid
🧑 person; adult
🧓 older person; elder
👩‍💻 woman technologist; developer coder
👨‍💻 man technologist; developer coder
🧑‍💻 technologist; developer coder
🧑‍🎨 artist; designer paint
🧑‍🚀 astronaut; space
🧑‍🍳 cook; chef
🧑‍🏫 teacher; school
🕵️ detective; investigate
💁 person tipping hand; info
🙋 person raising hand; question
🤷 person shrugging; dunno
🤦 person facepalming; facepalm
🙆 person gesturing ok; ok
🙅 person gesturing no; no
🧘 person in lotus position; yoga calm
🏃 person running; run
🚶 person walking; walk
💃 woman dancing; dance
👯 people with bunny ears; party
👪 family; parents
💬 speech balloon; comment chat
🗨️ left speech bubble; chat
💭 thought balloon; think`,
  },
  nature: {
    label: 'Animals & nature',
    lines: `🐶 dog face; puppy pet
🐱 cat face; kitten pet
🐭 mouse face; mouse
🐹 hamster; pet
🐰 rabbit face; bunny
🦊 fox; animal
🐻 bear; animal
🐼 panda; animal
🐨 koala; animal
🐯 tiger face; animal
🦁 lion; animal
🐮 cow face; animal
🐷 pig face; animal
🐸 frog; animal
🐵 monkey face; animal
🙈 see-no-evil monkey; oops
🙉 hear-no-evil monkey; deaf
🙊 speak-no-evil monkey; secret
🐔 chicken; bird
🐧 penguin; bird
🐦 bird; tweet
🦉 owl; wise night
🦆 duck; bird
🦅 eagle; bird
🐝 honeybee; bee busy
🦋 butterfly; insect
🐌 snail; slow
🐞 lady beetle; ladybug
🐢 turtle; slow
🐍 snake; python
🐙 octopus; sea
🐬 dolphin; sea
🐳 spouting whale; sea
🐟 fish; sea
🦀 crab; sea
🦔 hedgehog; animal
🌵 cactus; plant desert
🌲 evergreen tree; tree
🌳 deciduous tree; tree
🌴 palm tree; beach
🌱 seedling; grow plant new
🌿 herb; plant leaf
🍀 four leaf clover; luck
🍁 maple leaf; autumn
🍂 fallen leaf; autumn
🌷 tulip; flower
🌹 rose; flower love
🌻 sunflower; flower
🌸 cherry blossom; flower spring
💐 bouquet; flowers
🌍 globe showing europe-africa; earth world
🌙 crescent moon; night
⭐ star; favourite
🌟 glowing star; shine
✨ sparkles; magic new shiny
⚡ high voltage; lightning fast
🔥 fire; hot lit
🌈 rainbow; pride
☀️ sun; sunny weather
⛅ sun behind cloud; weather
☁️ cloud; weather
🌧️ cloud with rain; rain weather
⛄ snowman without snow; winter
❄️ snowflake; cold winter
🌊 water wave; sea ocean
💧 droplet; water`,
  },
  food: {
    label: 'Food & drink',
    lines: `🍏 green apple; fruit
🍎 red apple; fruit
🍐 pear; fruit
🍊 tangerine; orange fruit
🍋 lemon; fruit
🍌 banana; fruit
🍉 watermelon; fruit summer
🍇 grapes; fruit
🍓 strawberry; fruit
🍒 cherries; fruit
🍑 peach; fruit
🥭 mango; fruit
🍍 pineapple; fruit
🥥 coconut; fruit
🥝 kiwi fruit; fruit
🍅 tomato; vegetable
🥑 avocado; fruit
🥦 broccoli; vegetable
🥕 carrot; vegetable
🌽 ear of corn; vegetable
🥒 cucumber; vegetable
🫒 olive; greek
🧄 garlic; vegetable
🧅 onion; vegetable
🥔 potato; vegetable
🥐 croissant; bread breakfast
🍞 bread; toast
🧀 cheese wedge; cheese feta
🥚 egg; breakfast
🍳 cooking; egg breakfast
🥞 pancakes; breakfast
🥓 bacon; breakfast
🍔 hamburger; burger
🍟 french fries; chips
🍕 pizza; slice
🌭 hot dog; sausage
🥪 sandwich; lunch
🌮 taco; mexican
🥙 stuffed flatbread; gyro souvlaki pita
🥗 green salad; salad healthy
🍝 spaghetti; pasta
🍜 steaming bowl; ramen noodles
🍣 sushi; japanese
🍦 soft ice cream; dessert
🍩 doughnut; donut dessert
🍪 cookie; biscuit
🎂 birthday cake; cake birthday
🍰 shortcake; cake dessert
🍫 chocolate bar; sweet
🍯 honey pot; honey
☕ hot beverage; coffee tea
🍵 teacup without handle; tea
🧃 beverage box; juice
🥤 cup with straw; soda drink
🍺 beer mug; beer
🍻 clinking beer mugs; cheers
🥂 clinking glasses; cheers celebrate
🍷 wine glass; wine
🍸 cocktail glass; cocktail
🧊 ice; cold`,
  },
  activities: {
    label: 'Activities',
    lines: `⚽ soccer ball; football sport
🏀 basketball; sport
🏈 american football; sport
⚾ baseball; sport
🎾 tennis; sport
🏐 volleyball; sport
🏓 ping pong; table tennis
🏸 badminton; sport
🥊 boxing glove; sport
🎯 direct hit; target goal bullseye
⛳ flag in hole; golf
🏆 trophy; win award
🥇 1st place medal; gold first winner
🥈 2nd place medal; silver second
🥉 3rd place medal; bronze third
🏅 sports medal; medal
🎖️ military medal; medal
🎗️ reminder ribbon; ribbon
🎫 ticket; admission
🎟️ admission tickets; ticket
🎪 circus tent; circus
🎭 performing arts; theatre
🎨 artist palette; art design paint
🎬 clapper board; film movie
🎤 microphone; sing karaoke
🎧 headphone; music listen
🎼 musical score; music
🎹 musical keyboard; piano
🥁 drum; music
🎸 guitar; music
🎮 video game; game controller
🕹️ joystick; game
🎲 game die; dice luck
🧩 puzzle piece; puzzle jigsaw
♟️ chess pawn; chess
🎳 bowling; sport
🎉 party popper; party tada celebrate congrats
🎊 confetti ball; party celebrate
🎈 balloon; party birthday
🎁 wrapped gift; present birthday
🧗 person climbing; climb mountain
🚴 person biking; bike cycle
🏊 person swimming; swim
🏄 person surfing; surf`,
  },
  travel: {
    label: 'Travel & places',
    lines: `🚗 automobile; car
🚕 taxi; car
🚌 bus; transport
🚎 trolleybus; transport
🚑 ambulance; emergency
🚒 fire engine; emergency
🚚 delivery truck; truck shipping
🚲 bicycle; bike
🛴 kick scooter; scooter
🏍️ motorcycle; bike
🚂 locomotive; train
🚆 train; rail
🚇 metro; subway underground
🚊 tram; transport
✈️ airplane; flight travel
🛫 airplane departure; flight takeoff
🛬 airplane arrival; flight landing
🚀 rocket; launch ship deploy
🛸 flying saucer; ufo
🚁 helicopter; fly
⛵ sailboat; boat sea
🛳️ passenger ship; cruise ferry
⚓ anchor; ship
🗺️ world map; map
🧭 compass; direction
🏔️ snow-capped mountain; mountain peak
⛰️ mountain; peak summit
🏕️ camping; camp
🏖️ beach with umbrella; beach summer
🏝️ desert island; island
🏛️ classical building; museum acropolis
🏠 house; home
🏡 house with garden; home
🏢 office building; work office
🏗️ building construction; construction wip
🏘️ houses; neighbourhood
🏙️ cityscape; city
🌆 cityscape at dusk; city evening
🌃 night with stars; city night
🌉 bridge at night; bridge
🗽 statue of liberty; new york
⛲ fountain; park
🎡 ferris wheel; fair
🎢 roller coaster; ride
⏰ alarm clock; time wake
⌛ hourglass done; time
⏳ hourglass not done; waiting loading
📍 round pushpin; location pin place
🧳 luggage; travel suitcase`,
  },
  objects: {
    label: 'Objects',
    lines: `⌚ watch; time
📱 mobile phone; phone
💻 laptop; computer
⌨️ keyboard; type
🖥️ desktop computer; computer
🖨️ printer; print
🖱️ computer mouse; click
💾 floppy disk; save
💿 optical disk; cd
📷 camera; photo
🎥 movie camera; film video
📺 television; tv
📻 radio; broadcast
🔋 battery; power
🔌 electric plug; power
💡 light bulb; idea
🔦 flashlight; torch
🕯️ candle; light
📔 notebook with decorative cover; notes
📕 closed book; book
📖 open book; read docs
📚 books; library docs
📓 notebook; notes
📒 ledger; notes
📃 page with curl; document
📄 page facing up; document file
📰 newspaper; news press
🔖 bookmark; save
🏷️ label; tag
💰 money bag; money
💳 credit card; payment
🧾 receipt; invoice
✉️ envelope; email mail
📧 e-mail; email
📨 incoming envelope; inbox
📩 envelope with arrow; send
📤 outbox tray; outbox sent
📥 inbox tray; inbox
📦 package; box shipping release
📫 closed mailbox with raised flag; mail
✏️ pencil; edit write
✒️ black nib; pen write
🖊️ pen; write
🖌️ paintbrush; paint design
🖍️ crayon; draw
📝 memo; note write
📁 file folder; folder
📂 open file folder; folder
📅 calendar; date
📆 tear-off calendar; date schedule
🗒️ spiral notepad; notes
📇 card index; contacts
📈 chart increasing; growth up trend
📉 chart decreasing; down trend
📊 bar chart; stats analytics
📋 clipboard; tasks list
📌 pushpin; pin
📎 paperclip; attachment
🖇️ linked paperclips; attachments
📏 straight ruler; measure
✂️ scissors; cut
🗃️ card file box; archive
🗄️ file cabinet; archive
🗑️ wastebasket; trash delete
🔒 locked; lock secure private
🔓 unlocked; open
🔑 key; password access
🗝️ old key; key
🔨 hammer; build tool
🛠️ hammer and wrench; tools settings
🔧 wrench; tool fix
🔩 nut and bolt; hardware
⚙️ gear; settings cog
🧪 test tube; experiment test
🔬 microscope; science research
🔭 telescope; space
🩺 stethoscope; health
💊 pill; medicine
🧲 magnet; attract
🧹 broom; clean
🧺 basket; laundry
🛒 shopping cart; cart buy
🎓 graduation cap; graduate school
👓 glasses; eyewear
🎒 backpack; school
☂️ umbrella; rain
🔔 bell; notification alert
🔕 bell with slash; mute silent
📣 megaphone; announce
📢 loudspeaker; announce
🔍 magnifying glass tilted left; search find
🔗 link; url chain
🪄 magic wand; magic
🏁 chequered flag; finish race done
🚩 triangular flag; flag report
🏳️ white flag; surrender`,
  },
  symbols: {
    label: 'Symbols',
    lines: `❤️ red heart; love like
🧡 orange heart; love
💛 yellow heart; love
💚 green heart; love
💙 blue heart; love
💜 purple heart; love
🖤 black heart; love
🤍 white heart; love
🤎 brown heart; love
💔 broken heart; sad
❣️ heart exclamation; love
💕 two hearts; love
💖 sparkling heart; love
💯 hundred points; 100 perfect
💢 anger symbol; angry
💥 collision; boom
💫 dizzy; star
💦 sweat droplets; water
💤 zzz; sleep
✅ check mark button; done yes complete
☑️ check box with check; done
✔️ check mark; done yes
❌ cross mark; no wrong delete
❎ cross mark button; no
➕ plus; add
➖ minus; remove
➗ divide; math
✖️ multiply; math
❓ red question mark; question
❔ white question mark; question
❗ red exclamation mark; important
❕ white exclamation mark; important
‼️ double exclamation mark; important
⁉️ exclamation question mark; what
⚠️ warning; caution alert
🚫 prohibited; no forbidden
⛔ no entry; stop
🔴 red circle; red status
🟠 orange circle; orange status
🟡 yellow circle; yellow status
🟢 green circle; green status online
🔵 blue circle; blue status
🟣 purple circle; purple
⚫ black circle; black
⚪ white circle; white
🔶 large orange diamond; diamond
🔷 large blue diamond; diamond
🔺 red triangle pointed up; up
🔻 red triangle pointed down; down
⬆️ up arrow; up
⬇️ down arrow; down
⬅️ left arrow; left back
➡️ right arrow; right next
↩️ right arrow curving left; return reply
↪️ left arrow curving right; forward
🔄 counterclockwise arrows button; refresh sync
🔁 repeat button; repeat loop
🔀 shuffle tracks button; shuffle random
▶️ play button; play start
⏸️ pause button; pause
⏹️ stop button; stop
⏭️ next track button; next skip
🆕 new button; new
🆓 free button; free
🆗 ok button; ok
🆙 up! button; up
🆒 cool button; cool
🔝 top arrow; top
🔜 soon arrow; soon
ℹ️ information; info
🔤 input latin letters; abc
🔢 input numbers; 123
#️⃣ keycap number sign; hash
©️ copyright; c
®️ registered; r
™️ trade mark; tm
♻️ recycling symbol; recycle
🌐 globe with meridians; web internet
💲 heavy dollar sign; money
💱 currency exchange; money
🎵 musical note; music
➰ curly loop; loop
〰️ wavy dash; wave
🏳️‍🌈 rainbow flag; pride
🇪🇺 flag european union; eu europe
🇬🇷 flag greece; greece gr
🇵🇹 flag portugal; portugal pt
🇩🇪 flag germany; germany de
🇮🇹 flag italy; italy it
🇵🇱 flag poland; poland pl
🇳🇱 flag netherlands; netherlands nl`,
  },
}

/** The categories in picker order, parsed once. */
const order: Array<EmojiCategory['id']> = [
  'smileys',
  'people',
  'nature',
  'food',
  'activities',
  'travel',
  'objects',
  'symbols',
]

export const emojiCategories: EmojiCategory[] = order.map((id) => ({
  id,
  label: raw[id].label,
  emoji: raw[id].lines.split('\n').map((line) => {
    const space = line.indexOf(' ')
    const [name = '', words = ''] = line.slice(space + 1).split(';')
    return {
      emoji: line.slice(0, space),
      name: name.trim(),
      keywords: words.trim().split(/\s+/).filter(Boolean),
    }
  }),
}))
