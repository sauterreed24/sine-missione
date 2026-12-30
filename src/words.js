// Everything two men say to each other across the sand. One entry for every man you can meet. A line that starts with > is yours.
// o: the first time you meet. x: the same, if you killed his friend. r: you beat him and let him live. b: he has beaten you. c: you win with almost nothing left. s: you spare him. k: you do not. l: he wins.
// The story in story.js happens the night before; nothing here may give away more of it than the man himself would say in front of a crowd.
const men = `
= Sabinus
o Forty-one steps from the gate to here. I counted. | > Remember the number. You will want it on the way back. | I was going to say something. It was good, too. Now I have lost it.
r You were lucky. I have told everyone. | > Did they believe you? | The cook did not.
b I still have the sword I beat you with. I sleep next to it. | > Then you will not mind if I take it.
c Look at you. You can hardly stand. We are the same, you and I.
s I will tell them it was close. Let me have that.
k Blue hands. You cannot miss him.
l That was the third exercise! Did you see? That was the third exercise!
= Philoktetes
o Stand still a moment. No? Good. I hate men who stand still. | > What happened to your foot? | Nothing. Nothing happened to it. Who told you about my foot?
r You told them about the foot. | > I told nobody. | Then why does everyone look at it?
b You were too slow for a man with one good leg. Think about that. | > I have. I know where you land now.
c Both of us limping. Now you know how it is.
s I shall walk out. Slowly. Do not watch.
k Let me stand for it. On the good one.
l And I did it hopping!
= Atticus
o CAPUA! Look at him! He wants the river! And who does he find? | > You are very loud. | It is for them. Quietly, now: go home. He will drown you.
r You again. I told you. I told you what he was, and you still want to go down there. | > I am not afraid of water. | Neither were they.
b I sent you home once. That was a kindness, boy. | > It was a bad one. I came back. | They always come back. That is what is so tiring.
c Nine years I have stood on this spot. You nearly made it ten.
s Go on, then. Go and see him. I tried.
k Tell Oceanus I held the door. As long as I could.
l THIS TOWN HAS A DOOR! AND I AM THE DOOR!
= Oceanus
o I slept here last night. The sand is still warm. | > Then lie down again. | No. When I lie down I hear them.
r You know my name. Say it, before we start. | > Diocles. | Good. Now the other one may fight you.
b You went under. I watched you go. | > I came up again. | So did I. It is not the good part, believe me.
c You are standing. There is nothing in you, and you are standing. Then you do know how it is done.
s I had made up my mind to stay down. Give me a moment. I have to think of something else.
k No water. That is something. No water.
l Lie still. It stops, if you lie still.
= Crescens
o Third row, the blue dress. Do not look. She is here for me. | > She is waving at me. | She waves at everyone. That is what I love about her.
r You owe me a net, a tooth and one blue dress. | > She sends her regards. | That is a terrible thing to say to a man before work.
b Back for more? She laughed for a week. | > At which of us?
c A little lower and it would have been you on your knees. She likes knees.
s Eleven inns in this town, and I shall be thrown out of every one tonight. Come along.
k Four ribbons on that net. Give them back. They all think it was only one.
l Ladies! He was very brave, and I was very handsome.
= Hilarus
o A boy on his first day out took my sword once. They painted it on a wall. | > I have seen the wall. | Everyone has. It is a good likeness. My knees are too young.
r I had them leave a space on that wall. Under the other one. | > For my name? | For yours, or for mine. I have paid for the paint already.
b You dropped your shoulder last time. I nearly told you. | > Tell me now. | No, no. I have to earn a living.
c At your age I would have fallen over by now. At my age I have.
s Forty-five years old, and I am still finding out how to lose. Thank you. Help me with this knee.
k Fourteen fights. No. Fifteen. Write fifteen.
l Do you see? I am not only a painting.
= L. Raecius Felix
o I was born free. Nobody can make me stand here. | > Then why do you? | You are the third person to ask today. The first was my mother.
r I could buy you, you know. I thought about it. | > And? | I would only have to fight you to find out if you were worth it.
b My mother says you looked cold, lying there. She is knitting you something. | > Tell her red. It will not show the blood.
c Every blow you gave me I gave you back. You have still got one left over. How?
s Two shops, a house and a dog. And I have never been so pleased to have the dog.
k I signed it myself. Nobody made me. Nobody ever
l A free man, ladies and gentlemen. Free!
= Celadus
o You took my advice and washed. | > I came to fight you. | Then smile while you do it. They have walked in from the farms to see us.
r Eleven girls asked after me. Two of them asked after you. | > I will take the two. | You can have them. They only want to know what I am really like.
b You fell very well last time. Two of them fainted. | > It hurt. | It is supposed to. They can always tell.
c Look at the pair of us! Blood everywhere. They will be writing on the walls until morning.
s Help me up slowly. On this side. It is the better one.
k The jug. Give it to some boy. Tell him to fill it right to the top.
l Did you see that, my darlings? Somebody bring him some water. I mean it. Bring him water.
= Pardus
o There was a wolf in the hills above here. Four years I looked for her. | > Did you get her? | She got old. It is not the same thing.
r I followed you for three days on the road. You never knew. | > The second night you sneezed. | That was a different man.
b You smell of the same fear as last time. | > It is not mine. It is still on your hands.
c You bite, for something so nearly dead. Good. Most of them stop.
s I will go up the hill now. You will not hear me go.
k High up. Put me somewhere high up.
l Quiet. He is still warm. Quiet, all of you.
= Aiax
o Turn a little to the left. There. That is where the line runs. | > I am not a stone. | Everybody has one. Yours goes in by the collarbone.
r I looked at you for a long time after that. I had the line wrong. | > And now? | Now I have it.
b One blow. I told you it was only one. | > You will not get to look at me as long today.
c I hit you where it should have split. It did not split. I would have liked to work you.
s Eleven years I broke things that could not get up again. This is better.
k Who will feed the cats?
l There. You see? It was there all the time.
= Glaucus
o One, two, three. You blink on three. | > And what comes after six? | Nobody has ever stood there long enough to ask.
r I have been practising. Seven. I have got to seven. | > What about eight? | I thought we might find that one together.
b Six was enough for you. | > I counted. You hold your breath on five.
c Seven. That was seven. And you were still there!
s Wait. If you stop there, then what number is it?
k Seven. There is a seven
l One, two, three, four, five, six. And he falls down on six! They all do.
= Invictus
o That is close enough. | > I have to come closer than that. | I know. I have been trying to think of another way.
r You left a mark on my arm. I have been looking at it. | > Does it hurt? | It did. I was sorry when it stopped.
b You came nearer than the others. I did not enjoy putting you down. | > Then do not. | Step back, please.
c You are leaning on me. No. Stay there. It is all right.
s Your hand is warm. I had forgotten that they are.
k Come here. Closer. I do not want to be on my own for this.
l Please do not touch him. I will do it. Nobody touch him.
= Vercatus
o I used to take people over the river. A copper to go. A copper to come back. | > What if they had no money? | Then they saw a lot of the river.
r I owe you a crossing. | > I never paid you. | No. But you brought me back.
b Same current. Same boat. Same man in the water. | > This time I brought a pole.
c All that way across, and we are both sinking.
s I never took anybody over who gave me back the fare. Thank you.
k It is wide, this one. I cannot see the other side.
l Mind the step, sir. Mind the step.
= Tigris
o I did a wedding yesterday. They gave me cake. I have kept you some. | > Why? | In case I forget that I liked you.
r They told me I lost. Is it true? I only remember the cake. | > It is true. | Oh, good. I was afraid I had hurt somebody.
b I am so sorry about last time. I do not know what I did. | > You did it very well. | Please do not cut me first. That is all it is. Do not cut me first.
c Was I dreadful? You look as if I was dreadful.
s Is it finished? Did I win? No? That is quite all right.
k There was a big yellow river, and we all
l What did I do? Is he asleep? Somebody tell me what I did.
= Danaus
o "I came to fight you." That is what you say, is it not? With the chin. | > I came to | "...to fight you." Yes. You do it a little lower than I do.
r I have been doing you all winter. People pay. You are my best one. | > Do me losing. | I would have to have seen it.
b I did you falling over, in Vienna. They made me do it twice. | > Do this one next.
c Wait, hold that. The breath, and the shaking hand. I can use that.
s Do you know what I sound like? My own voice? Neither do I. I shall have to go and find out.
k Do not let me go as you. Let me think. There was one that was mine
l "I came to fight you!" Thank you. Thank you. You are too kind.
= Epona's Son
o She has her ears back. She does not like the look of you. | > There is nobody there. | No. She said that you would say that.
r You did not kill me. She has been cross with you ever since. | > And you? | I have been riding. It rained. It was very fine.
b I rode over you. I am sorry. She tried to miss. | > She will have to try harder. I am not getting out of the way.
c You have the hoof marks, and you are still on your feet. Vinda, look at this one.
s Then I must walk home. It is a long way without a horse.
k There. There she is. Good girl. Good girl.
l Do not look, Vinda. Come away. It is done.
= Cunobarrus
o Give me your hand. | > Why? | I only want the one. I will have the rest out after it, like an eel.
r You got out of the mud. Not many do. | > I left some skin in it. | I know. I kept it.
b You were soft in the middle. Eels are, too. | > Try the outside. It has got harder.
c Slippery to the end, you. I had you twice.
s Let go of me, then. That is new. It is always me who lets go.
k My mother was dark. I never told anybody. She was dark as the marsh.
l Got him. Got him! I told you, you just do not let go.
= Verica
o You may kneel, if you wish. Most people do it later. | > To whom? | My great-grandfather was a king. He asked Rome to help him. Never do that.
r I was told that you spoke of me with respect. | > I said you hit like a tax collector. | Then I was misinformed.
b You had your chance to kneel. | > I did kneel. I was looking for my teeth.
c Two paces of ash wood, and you walked through all of it. My people would have made you something.
s I am in your debt. We are very bad at debts. Ask the Romans.
k On my feet. I will have it on my feet.
l Rise, somebody, and carry him out properly.
= Lupus
o You are tired already. | > I have not moved. | You will. Then you will stop. I only have to be there when you stop.
r Two hundred miles since then. You were in front of me the whole way. | > I never saw you. | No. The deer never does.
b That look you had, at the end. I have seen it on stags. | > This stag has turned round.
c You ran at me. Nothing has ever run at me before.
s Go on, then. Run. I will give you until morning. No? I am only being polite.
k Do not stop. If you stop you get cold.
l There. That is the look. Now you can rest.
= Mordax
o Did you bring me an ending? | > A Greek, a Gaul and a gladiator walk into a river. | Yes. And?
r I have a new one. A man comes back to life in a muddy field. | > And? | That is all of it. It is the best one I know.
b You came all this way through the mud, and you still have no ending. | > I have one. You are standing on it.
c Ha. You are deader than I am. Ha! That is nearly it. That is nearly it.
s No, wait. I think I have it. He says to the ferryman. Oh. No. It has gone.
k A Greek, a Gaul and a
l Nobody laughed. Did you hear that? Nobody ever laughs.
= Cassius
o Your left strap is twisted. | > Is it? | No. But you looked. The Tenth would have had you digging ditches for that.
r You broke my line. | > It was only you. | That is what was wrong with it.
b Twenty years a soldier, and I still tidied up after you. | > You left the gate open, old man.
c You held. By every god, you held. There was a place for you in my century.
s Permission to fall out. You have to say it. Somebody has to say it.
k Tell them to keep walking up and down. I cannot sleep if they stop.
l Fold his cloak for him. Properly. Edges together.
= Baeticus
o Have you seen the scar? You must see the scar. That was a bull. | > What did you do to him? | I jumped over him, for money. He only wanted to be left alone. Now it is my turn to be the bull.
r I went round to tell the bull about you. | > What did he say? | He agreed with me.
b Did I leave a scar? Show me. Oh, that is a poor one. | > I will leave you a better one.
c You did not step aside. A bull remembers a man like that.
s Look at that! That will go right across the other one. Thank you!
k Do not let them eat him. The old one. He is in the far field.
l OUT OF THE GATE! STRAIGHT THROUGH THE FENCE!
= Mansuetus
o After you. | > No. After you. | Please. I promised a goddess I would live to thirty. That was two years ago, and I have been careful ever since.
r I asked Venus about you. She does not answer, but she did not say no. | > You could simply hit me. | I could. You first.
b You were in a hurry last time. | > I was. I have all day.
c We ought to have sat down and talked. Look at the state of us.
s I did wonder what she wanted. I think it may have been this.
k I did promise. Tell her I did wait to be asked.
l I am so sorry. You would keep coming towards me.
= Ferox
o ... | > Nothing to say? | Listen. She is awake.
r You. | > Me. | She let the keeper brush her. After you left. I do not know why I am telling you.
b You went down with your eyes open. Good. She likes that. | > I was watching you.
c Hurt. Both. Good.
s You sat down next to me. Like she did.
k Leave the cage open.
l Do not come down here. Any of you. He is not for you.
= Barcas
o Do you know how you kill a tuna? You get in with it. | > And if it does not want to be killed? | It never does. That is why you have to get in.
r You are the one that got away. I have told people you were bigger. | > How big? | I ran out of arms.
b I had you in the net like a sack of lemons. | > The net is dry today. | It is NOT dry. Who told you it was dry?
c Out of the net and into the boat, and still kicking.
s Back you go, then. When they look at you like that you put them back.
k Wet rope. I can smell it. That is home.
l That is a fish! THAT is a fish!
= Garamas
o You drank before you came out. I saw you. Two cups. | > It is hot. | This? This is the evening.
r I walked eleven days to tell my grandmother about you. | > What did she say? | She said, did you offer him water.
b You left a very deep mark in the sand. My people would say you wanted to stay. | > I am only passing through.
c Your lips have split. That is nothing. When they stop hurting, then you may worry.
s I painted my feet this morning, so that it would know who came. Now it knows both of us.
k It is quite flat, and you can see all the way.
l Give him water. One does. Even now.
= Masinissa
o Tum. Ta-tum. Tum. Do you hear what your sandals are doing? | > Walking. | They are following me. They have been since the gate.
r You came in on the wrong beat last time, and it worked. I have thought of nothing else. | > I cannot count. | That must be it.
b You danced beautifully, right up to the end. | > I have brought my own drum.
c Listen. Yours and mine. They are both going like that. Tum tum tum tum.
s Leave it there, on the up. Let it hang. Yes. That is how you finish.
k Slower. A little slower. There...
l And ONE. You always wait for the one.
= Mavortius
o My brother says that you look tired. | > Tell him I slept well. | He says you should have had the other bed. He was not using it.
r I lay one plate now. | > How is it? | Quiet. He has stopped finishing my sentences. I keep leaving room.
b He said you would come back. I said no. Now I owe him my supper. | > Then I will help you pay it.
c You hung on. He was the one who hung on. I did not know there was another.
s Put your hand here, on the rope. Now pull. There. That is what I wanted. Somebody at the other end.
k Move over, Gemellus.
l He is asking if you are cold.
= Serapion
o Do you know what this is called? No, do not look down. Here. The little hollow over the collarbone. | > What does it matter? | One likes to know where one is going.
r You have healed badly. Who sewed that? | > A friend. | Then she was fond of you. It is too tight.
b I had such a clear view last time. You are very well arranged inside. | > You will have to manage from the outside.
c By my count you ran out some time ago. That is most interesting. What are you using?
s A mercy. Well. That is not one I ever found when I looked in there.
k Ah. The big one, under the arm. That is quick. That is good work. I would have
l Somebody hold a lamp. No? Then I must remember it.
= Ammonius
o Put a coin on yourself. Ten to one. | > You have no money. | That is why it is such a good price.
r I bet on you, you know. Last time. | > You were fighting me. | I have never made a better bet in my life, and he will not pay me.
b You watched my shoulder. They all watch the shoulder. | > Today I am watching your feet. | Oh. Oh, that is not fair.
c Double or nothing? I am joking. I am not joking.
s Honestly? I am grateful. You see, it sounds wrong. Nobody ever believes that one.
k No, really. This time it really does
l I told you! Ten to one! Who took it? Do not go. Who took it?
= Urbicus
o "Whoever you defeat, kill him." That is on the stone. Good advice. | > Whose stone? | Mine. I mean, the other Urbicus. He was twenty-two. I am twenty-six. I have been thinking about that.
r I told Lauricia about you. She wants you to come to dinner. | > Are you allowed to say the poem? | Not at dinner.
b The rent is paid until autumn. That was you. She says thank you. | > Tell her it is due again.
c Thirteen fights, he had. I counted yours while we were at it. You ought to be dead.
s I spared one once. I always wondered how he felt. He felt like this. He must have been so angry.
k She is five months old. She has just learned to
l Whoever you defeat. Whoever you defeat... No. Let the crowd say it.
= Ptolemaeus
o Citizens! This is the very spear with which I | > Not that one. | ...No. You are quite right. It is only a spear. It is a good one, though.
r They ask for the crocodile and I tell them about the market instead. | > And do they stay? | Some of them pull out a chair.
b In the version I tell, you were nine feet tall. | > And in the version that happened? | You were very hard to beat, and I was sick afterwards.
c Look at the blood! Nobody will believe this one. And this one is true!
s He was called Horus. The man you beat. If anybody asks. He carried fish.
k It is not like I told it. It is much quieter.
l And that, my friends, is exactly how it happened. For once. Exactly.
= Palumbus
o Is this your first time? You hold your breath like a first time. | > I am not dancing with you. | Of course you are. We have started.
r You trod on me. I have not been able to turn left since. | > You could stand still. | I could also be a tree.
b You were very good, up to where I tripped you. | > There was no music. | There is always music.
c Heavens. You are holding me up. Or I am holding you.
s You let the phrase finish. That is so rare. Most people simply stop.
k Do not let me fall flat. On the side. The arm goes here
l And round, and round, and he sits down. Bow. Bow, you oxen. He was good.
= Nikostratos
o That nose. Whoever did that to you was dropping his elbow. | > Yours is very straight. | Yes. My brothers all hate it.
r My father saw our fight. He said, "Now you look like one of the family." | > What did your mother say? | She cried. She had liked the nose.
b You threw me eleven good blows and I gave you all of them back. | > I have brought a twelfth.
c You hit like my uncle. Please do not come to the house.
s Is it broken? Feel it. Is it? Oh, they will be so happy.
k Straight, though? Is it still straight?
l Not a mark on me. Look. Look at that.
= Dexiphanes
o I shall come at you from the right. | > You are lying. | I am telling you the truth, so that you will think so.
r I wrote you a verse. It is about patience. | > Read it. | It is not finished. That is rather the point of it.
b You believed the first one. | > I will not believe any of them today. | That was the second one.
c The blow behind the blow behind the blow. And there was one of yours behind that. How lovely.
s I threw it all away in the first line. A bad habit. Good poets save something.
k Oh, I see. You meant that one.
l "He fell for what he saw. The rest was art." Eleven syllables. More or less.
= Euxenius
o You look better from up there. Down here one sees the paint. | > It is not paint. | No. That is what I tell them, too.
r An actor should never come back after the last act. | > And yet here you are. | They clapped, dear boy. What was I to do?
b You died very well last time. A little quick at the end. | > I was not dying. | That is why it was so good. One should never know.
c Look at your hands! Nobody could play that. Up there they think you are pretending.
s I have died four hundred times, and nobody ever forgot his line before. Yours was "Die". Never mind. This is better.
k No, no speech. After four hundred of them. Look at that. They have gone quiet for me.
l Hold it. Hold it. Let them come to you. And now the curtain.
= Carpus
o There were seven of us in one room. You learn to fight close. | > What did you fight about? | The blanket.
r You threw me halfway to Ostia. | > You are very light. | I have been eating. Feel that. That is barley, that is.
b I was in under your arm for an hour. It is nice in there. | > You are not coming in again. | I am in already.
c You are leaning on me. Go on. I have had four brothers asleep on me.
s My mother is up there. Fourth level, no cushion. She will have her eyes shut. Wave to her.
k Do not let her look. Fourth level. Do not
l MAMA! MAMA, LOOK! Not at him! At me!
= Triumphus
o Is it now? I thought it was tomorrow. | > It is now. | Wake me when you have done something.
r Forty wins. And then I had to say forty and one loss. It spoils the sound of it. | > I could make it two. | I got up early for you. I want you to know that.
b Forty-one. You were number forty-one. I sent the figure to be painted. | > Tell them to wait before it dries.
c There, now I am awake. Now I am awake! And you want to stop?
s I was born in this building. Under it, anyway. It would be stupid to die in it on a Tuesday.
k My mother sold cushions here. She would say, "Sit up straight. They are looking."
l Forty-one! Now I am going back to bed.
= Priscus
o You slept badly. | > How do you know? | Everyone does, the night before me. Eat something next time.
r You did not finish me. Verus was unbearable. He made soup. | > Was it good? | No. Lift your shield. Higher.
b You came off the wall well. Not many come back to a wall. | > I found the door. | There is no door.
c We were both leaning on the same shield. Did you notice that? Verus will not believe it.
s Good. Help me get up before he sees. He worries.
k He will shout. Let him. He never could sit still.
l That is how it is held. Up. Like that. Somebody help him up.
= Verus
o That is Titus. That is the box. And that is fifty thousand people, eating nuts. | > Priscus sends his regards? | He said, "Keep it up." He meant the shield. I have not got a shield.
x I have moved to the middle of the bench. It is a very long bench. | > He held well. | Do not. Not you. Do not tell me how he held.
r Twenty years on the same bench, and I have to come all this way to find somebody new to talk to. | > You talk. I will hit you. | That is what he always says.
b I said your name for you, you know. When you were lying there. Just to try it. | > How did it sound? | A bit early.
c Look at us! He and I once went until noon. You would have been good company.
s Well, get me up. We have some names to say, and I cannot say them lying down.
k Tell him that I swam. He will know what for.
l I promised I would say it. So I shall. All of you, be quiet. This was his name.
= attilius
o This is my third fight. Is it yours? | > No. | Then you go first. I am told the new man always wins.
r They scratched me on a tomb, you know. With my knees bent, like that. | > It is a good drawing. | I was twenty. I look as if I knew what I was doing.
b Another veteran! Where do they all come from? | > You had luck. | Everybody says that. Three of you now.
c I thought it would be harder. No. I thought it would be easier. I do not know what I thought.
s Is that it? Does one just get up? Nobody has shown me this part.
k I signed for four years. It is still the first
l I won again! I WON AGAIN! Is somebody drawing this?
= ostorius
o You lead with the left foot. | > You have only just seen me. | I have seen you fifty-one times. The faces are different.
r Fifty-one, and one that I do not talk about. | > You could talk about it to me. | You were there. What would be the use?
b You did the clever thing. They all do the clever thing about here. | > Today I will be stupid. | Now that worries me.
c I never saw that one before. In fifty-two fights. Would you do it again, slowly?
s Free men can stop whenever they want to. I have been meaning to try it.
k Fifty-one. Put fifty-one. It is a better number.
l Fifty-two. My wife will want to know what kept me.
= petraites
o You have drunk out of me. | > I have what? | The green cup, with the two fighters. The one who is winning is me.
r They are making a new cup, and they asked who should be on it. | > What did you say? | I said make the other one better looking this time.
b They sold four hundred of you, lying down. In glass. | > They will have to melt them.
c Everybody up there is holding one of my cups. Not one of them has drunk. Listen to that!
s Then I must be the one lying down on the new one. Tell them to do the hair properly.
k Glass, you know, lasts longer than anything. As long as nobody drops it.
l One more? DO YOU WANT ONE MORE?
= columbus
o Smell the point of my sword. | > What is it? | They named it after me. That is all I got for winning.
r Still here. Still burning. You did not put it out. | > I tried. | Many people have tried. Try harder tonight.
b I died of a scratch once. You did not even get the scratch. | > I got it. Look. | Oh, my friend. Then we had better be quick.
c You see how it is? The wound is nothing. It is what they rub in it afterwards.
s Look at the cut. Clean. Nobody put anything in it. You have no idea how kind that is.
k That one was only iron. Good. Only iron.
l I won! Keep that man away from my arm. KEEP HIM AWAY FROM ME!
= spiculus
o He gave me two palaces. I never found all the rooms. | > Who did? | You are too young. He sang.
r He sent a boy to find me, on the last night. I was at home. I told the boy to say I was not. | > Why? | Because I knew what he wanted me to do. And I would have done it so gently.
b You do not call for help. I noticed that. | > Whom would I call? | That is what he said.
c You are still alive, and there is nobody at the door for you. There is only you. I see.
s Go, then. When somebody sends for you, go to them. Whatever they have done.
k Say that I was not at home.
l Salute him. He came by himself, and I had an army.
= carpophorus
o A bear breathes out before she charges. A lion looks away. You did both. | > And which am I? | I do not know yet. That is why I am enjoying myself.
r I have hunted everything there is, and I still have one hole in me, and it is yours. | > Show it to the bears. | I did. They were very impressed.
b Twenty animals in one day. You make twenty-one. | > I am not in the mood to be stuffed.
c A wounded one is always worse. I say so to everybody. And then I walked right up to you.
s You look away before the last blow. So does she. I ought to have known.
k It was the one from the north. It was always going to be the one from the north.
l Do not cheer. When it is a good one you ought to be quiet for a moment.
= asteropaeus
o A hundred and seven. | > Good evening to you, too. | I find it saves time.
r A hundred and seven. And then there was you, so I began again. | > What are you up to? | One. You are standing in front of two.
b A hundred and eight. I scratched it on the wall next to the oven. | > Leave some room beside it.
c You counted too! I saw your lips. What was I?
s Do they count if you are alive afterwards? They do? Then I must go back through all of them.
k What was the number? Somebody say the number.
l A hundred and eight! Write it bigger than the others.
= hermes
o Hermes, delight of the age. Hermes, master of every weapon. Hermes... | > How long is it? | Fifteen lines, and every one begins with me. You will not hear the end of it.
r Martial asked me who you were. I said nobody. | > Thank you. | Then I sat up all night trying to do that thing with your wrist.
b I beat you with three weapons. Two of them were for my own pleasure. | > Bring a fourth. | I have only got two hands. It is my one weakness.
c You had an answer to all three of me! Then I must become somebody else. How exciting.
s Hermes, who was beaten. It does not scan. He will have to change the whole line.
k Hermes, all of them at once, and only one. That was the last line. I never understood it.
l Hermes, need I say it, wins.
= pacideianus
o I hate you. I want to say so first, so that there is no confusion. | > You do not know me. | I do not need to. I shall take one in the face, and then I shall put this in your lungs.
r I have thought about you every day, and I have hated every one of those days. | > You look well on it. | Thank you. It keeps me warm.
b You remember the plan. | > In the face, and then the lungs. | It is a good plan. I see no reason to change it.
c You took one in the face! So that you could reach me! That is MY plan!
s I will never forgive you for this. Good. Now I have something to get up for.
k I hated you more than any of them. I want you to know that. It was an honour.
l In the lungs. As I said. I did say it. Everybody heard me.
= verus
o They told us that we could bring a friend. | > I brought one, too. | Good. Ours is the only fight anybody ever wrote down, and it ended with two men walking out.
p They told us that we could bring a friend. | > I brought one, too. | < Good. He will need somebody to lean on. | Ours is the only fight anybody ever wrote down, and it ended with two men walking out.
r Two palms and two wooden swords. We have to share a shelf. | > And you came back? | He snores. I needed the air.
b We were going to let you up. But then he looked so pleased with himself. | > He is about to stop.
c You two were watching each other. All the time! That is how it is done. It took us twenty years.
s He gave up at the same moment that I did. He always does it. It is so annoying.
k Is he up? Look over there. Is he up?
l Priscus! Lift your finger! No, the other man's. He has won enough.
= priscus
o You brought somebody. Good. | > So did you. | Twenty years ago. I have not been able to get rid of him.
r He has talked of nothing else since. | > And you? | I thought it was well held.
b Stand closer to your friend. | > Why are you telling me? | Because last time it was over so quickly.
c You both went down on one knee, and you both got up. I saw that.
s Both of us at the same time. Again. I expect he will want to write to somebody.
k Do not let him do anything stupid.
l That is enough. Put it down, Verus. That is enough.
= crixus
o Do you still ask before you leave the kitchen? | > Nobody chains us. | No. They told us that, too. Then we counted the knives.
r You are still in here. The gate was open. | > It is a very well-made gate. | We took it off its hinges. They were on the outside.
b Come out of there! You fight for the man who feeds you. | > I fight for the man beside me. | Then where is he?
c You went THROUGH me. That is how you do it. Straight through. Now do it to them.
s Three hundred of them had to fight on my grave. Romans. He made them do it for me. What would you like?
k Thirty thousand of us on that hill. It took them all day.
l Get up. GET UP! They want you on the floor. Do not give it to them!
= flamma
o Four times they gave me the wooden sword. | > Why did you give it back? | Have you ever held one? It weighs nothing at all.
r You are the fourth man to beat me. I liked the other three as well. | > Take the wooden sword. | You first.
b You could be at home. | > So could you. | This is where I keep my things.
c Do you feel that? In your chest? You will not get that growing beans.
s Four times now. Delicatus will have to add a line. He pays by the letter, poor man.
k Tell Delicatus to put "Syrian". They always forget to put it.
l AGAIN! Who is next? Do not close the gate. Who is next?
= commodus
o You may surrender now. The others all find it convenient. | > And if I hit you? | Nobody has asked me that before. Guards, what happens if he hits me?
r I had your name taken off the list. There was never any fight. | > You have a scar on your chin. | Hercules had one just like it.
b Seven hundred and thirty-six. I shall send you a bill. A million a day. | > Send it to your wrestler. | What wrestler?
c You are bleeding on an emperor! You are bleeding, and you will not lie down! Why will nobody lie down?
s You will tell them that I allowed it. You will tell them! Come back here!
k Nobody ever hit me. All those years. I thought I was good.
l Hercules! HERCULES! Louder! I can hear who is not shouting!
= bato
o You are the third today. | > I can wait until tomorrow. | He cannot. That is him, up there. The one who is leaning forward.
r They gave me a splendid funeral, you know. He wept. | > Was he sorry? | He was sorry that it was over.
b The third one always comes in clean. You looked so rested. | > You were lucky it was only three.
c Now you know what it is to be the second. Shall I find you a third? No. I am only tired.
s Only two of you, then, and home. Do you know how long it is since I went home?
k Good. Tell him that it was only the once. He cannot have it again.
l And who is the fourth? Come on. Ask him! Ask him who is the fourth!
= spartacus
o You came in through the gate. | > There is only one. | There is a kitchen. There is always a kitchen.
r You beat me, and they put you back in your cell, and they locked it. Did you notice? | > I noticed. | Good. That is how it starts.
b Get up. It was never you that I was fighting. | > It felt like me. | It always does. That is how they manage it.
c On one knee, with the shield in front of you, and still coming. Who told you about that?
s Now look up there. Look how few of them there are. Count them, some time.
k They will look for me among the dead. They will not find me. Tell them that.
l Do not cheer. That was one of ours.
`;
// what he thinks of the way you are armed: his class, then yours
const ARMS = `
murmillo murmillo|Two doors, facing each other. Somebody will have to knock.
murmillo thraex|That little crooked thing. What do you do with it, prune?
murmillo hoplomachus|A long stick. When I am past the point, what is the rest of it for?
murmillo secutor|An egg with two holes in it. Can you even see me?
murmillo retiarius|Somebody left the fish market open.
murmillo dimachaerus|Two swords, and nothing to stand behind. I give you until the first cloud.
murmillo provocator|A nice breastplate. It is a pity about the rest of you.
murmillo scissor|What happened to your arm? Did you lose it in a drain?
thraex murmillo|You brought your own wall. I brought something that bends.
thraex thraex|Another crooked sword. One of us is going to be embarrassed.
thraex hoplomachus|All that spear, and a plate to eat off.
thraex secutor|No crest, no feathers. You look like something that was boiled.
thraex retiarius|No helmet? It is brave to show them the face. It is a brave face.
thraex dimachaerus|Two straight ones do not make a crooked one, friend.
thraex provocator|A soldier's coat. Where are the other five thousand?
thraex scissor|Now that is a hook. Mine is only a hint.
hoplomachus murmillo|Take your time. It is a long walk to me from over there.
hoplomachus thraex|You would have to stand on a box.
hoplomachus hoplomachus|Two spears. This could take until supper.
hoplomachus secutor|Two little eyeholes. I have a point that fits them exactly.
hoplomachus retiarius|Three points? I always thought that was a lack of confidence.
hoplomachus dimachaerus|Short arms and short swords. I am so sorry.
hoplomachus provocator|A square of iron on the chest. That is kind. It gives me something to aim round.
hoplomachus scissor|That thing is for scraping boats.
secutor murmillo|You have fins on your hat. I was trained to chase fish.
secutor thraex|That griffin on your head will make a good handle.
secutor hoplomachus|Poke away. It all slides off.
secutor secutor|It is like looking into a spoon.
secutor retiarius|There you are. I have been running after you people all my life.
secutor dimachaerus|Swing them both. There is nothing on this head to catch.
secutor provocator|You are dressed for a parade. I am dressed for this.
secutor scissor|They built you to catch net men. So was I. Shall we see who was built better?
retiarius murmillo|A fish on your helmet! They do make it easy for me.
retiarius thraex|You have a bird on your head, and I have a net.
retiarius hoplomachus|You have one point. I have three, and I throw things.
retiarius secutor|Oh, no. It is one of you.
retiarius retiarius|We are going to get into the most dreadful knot.
retiarius dimachaerus|Two swords. That is two things that catch.
retiarius provocator|You will be hot in all that when you have run round me twice.
retiarius scissor|You are the ones who cut nets. Do you know how long these take to mend?
dimachaerus murmillo|You brought a wall. I brought two ways round it.
dimachaerus thraex|One bent sword. Were they out of straight ones?
dimachaerus hoplomachus|You will get one poke. Make it a good one.
dimachaerus secutor|I shall play a tune on that helmet.
dimachaerus retiarius|You will throw it, and then what will you do?
dimachaerus dimachaerus|Four swords, and not a shield between us. Somebody up there is very happy.
dimachaerus provocator|You are covered in front. I never stay in front.
dimachaerus scissor|Is that a cup on your arm? Shall I fill it for you?
provocator murmillo|Heavy, is it not, by the end? They never tell you about the end.
provocator thraex|Come round the shield, then. I have been waiting for that since Judaea.
provocator hoplomachus|I have stood in front of more spears than you have had breakfasts.
provocator secutor|You cannot breathe in that thing. I can hear it from here.
provocator retiarius|Take your time, fisherman. I am not going to chase you.
provocator dimachaerus|Two swords. So it is nothing but mistakes, and only the one lesson.
provocator provocator|Same kit, same drill. It comes down to who stood there longer.
provocator scissor|What a lot of tricks to have on one arm.
scissor murmillo|That is a good big shield. I collect them.
scissor thraex|You have a hook that cuts. I have one that keeps.
scissor hoplomachus|Hold it out a little further. I will take it by the shaft.
scissor secutor|They told you I was only for net men, did they?
scissor retiarius|I have been cutting your sort out of their own rope for years.
scissor dimachaerus|Give me one of them. You will not miss it.
scissor provocator|The straps on that plate are at the side. I always start at the side.
scissor scissor|Two hooks. We are going to have to cut each other loose.
`;
// what he has heard about somebody you met before him. k: you killed that man. s: you let him live
const LINKS = `
Atticus|Sabinus|s|Sabinus has bought me a drink every night, to tell me how lucky you were.
Atticus|Sabinus|k|The boy was nineteen. He practised before breakfast.
Oceanus|Atticus|s|Atticus told me not to hurt you. He has never said that before.
Oceanus|Atticus|k|Atticus stood in front of me for nine years. I never knew what for. Now there is a draught.
Hilarus|Crescens|k|Crescens owed me nineteen coins. I find I miss being owed.
L. Raecius Felix|Hilarus|s|Hilarus says you helped him with his knee. Nobody helped me with anything when I lost to that boy.
L. Raecius Felix|Hilarus|k|You killed Hilarus. That old man taught half this town to hold a sword.
Celadus|Crescens|s|Crescens says you are prettier than he is. I have come to look into it.
Celadus|Crescens|k|Do you know how many of them are crying over Crescens? I had no idea. I am rather jealous.
Celadus|L. Raecius Felix|k|There is a dog sitting outside the house of Felix. It will not come in. That was you.
Glaucus|Aiax|k|I have been feeding the cats for Aiax. There are nine of them. I can only count to six.
Invictus|Glaucus|s|Glaucus shouted "seven" all night. I live next door.
Invictus|Glaucus|k|It has been very quiet through the wall, since Glaucus.
Danaus|Tigris|s|"I am so sorry, did I win?" That is Tigris. He does weddings with me now.
Danaus|Tigris|k|I used to do Tigris. Nobody laughs at that one any more.
Epona's Son|Danaus|s|Danaus did you for us in the tavern. The horse liked it.
Epona's Son|Danaus|k|You killed the mimic. Now there is only one of everybody.
Lupus|Cunobarrus|s|Cunobarrus has a grip mark on his own arm from you. He is proud of it.
Lupus|Cunobarrus|k|I followed you from the marshes. There was nobody else left to follow.
Lupus|Verica|k|They burned Verica on a big fire. He would have said it was too small.
Mordax|Lupus|s|A man told a wolf to run home. Lupus has been telling everyone. It is a good one.
Mordax|Lupus|k|The wolf man is dead. That leaves you and me and the mud.
Mansuetus|Cassius|s|Cassius says you hold a line. He does not say that about his sons.
Mansuetus|Cassius|k|I water the olives of Cassius now. Somebody has to.
Ferox|Mansuetus|s|The quiet one came down to see her. He sat outside. He said you were all right.
Ferox|Mansuetus|k|The quiet one used to bring her meat.
Masinissa|Barcas|s|Barcas says that you were as big as a boat. Turn round. No. Not quite.
Masinissa|Barcas|k|They rolled Barcas up in his own net. It was still wet.
Mavortius|Garamas|s|Garamas offered us water when he came through. He offered my brother some, too.
Mavortius|Garamas|k|The boy from the desert is dead. My brother is showing him where to sit.
Mavortius|Masinissa|k|It has been very quiet here without the drummer. We both noticed it.
Ammonius|Serapion|s|Serapion wants to buy your liver. I said I would ask.
Urbicus|Ammonius|s|Ammonius owes me for that bet he made on you. You could lean on him for me.
Urbicus|Ammonius|k|You killed Ammonius. He owed everybody in this port. There were four hundred people at the funeral.
Ptolemaeus|Urbicus|s|Urbicus told me his poem and I told him my crocodile. We both cried.
Ptolemaeus|Urbicus|k|Lauricia came to see me. She wanted a story about him. I could not think of one. That has never happened to me.
Dexiphanes|Nikostratos|s|Nikostratos goes round showing people his new nose. He is unbearable.
Dexiphanes|Palumbus|k|I had to write four lines for the tomb of Palumbus. Nothing stands still in any of them.
Euxenius|Dexiphanes|s|Dexiphanes read me the verse about you. It is not as good as he thinks, but you are in it.
Euxenius|Dexiphanes|k|You have killed our only poet. I have had to write my own notices.
Euxenius|Palumbus|k|You let the dancer fall. I would have caught him.
Triumphus|Carpus|s|Little Carpus sleeps on my feet now. He says that you are warmer.
Triumphus|Carpus|k|His mother still comes. Fourth level. She sits there with her eyes shut.
Priscus|Triumphus|s|Triumphus was up before noon today. I do not know what you did to him.
Priscus|Triumphus|k|Triumphus never could get up in the morning. I went to wake him all the same.
Verus|Triumphus|k|Forty wins, and you stopped the old sleeper. Priscus went to wake him, next day. He forgot.
Verus|Priscus|s|He ate some soup. He complained about it. So I shall only hurt you a little.
ostorius|attilius|s|You met the boy, then. Third fight. I remember my third.
petraites|attilius|s|They only scratched Attilius on a wall. I am on glass.
columbus|petraites|s|Petraites gave me one of his cups. I do not drink from cups that people give me.
spiculus|columbus|s|Columbus will not take my hand. He asks what is on it.
hermes|asteropaeus|s|Asteropaeus told me his number. I told him mine is one. There is only one of me.
pacideianus|hermes|s|I hate Hermes as well. I wanted you to know that you are not special.
flamma|bato|s|Bato says that three in a day is too many. I said, only three?
commodus|flamma|s|I offered Flamma a wooden sword. He gave it back to ME.
bato|commodus|s|You hit an emperor. In the face. I heard about it even where I was.
spartacus|crixus|s|You met Crixus. Did he shout? He always shouts. I miss it very much.
crixus|spartacus|s|He sent you, did he not? He always sent somebody. I ought to have waited for him.
priscus|verus|s|He told you that I snore.
`;
// when the same man comes round again and you have both said your piece
export const AGAIN = {
  lost: ['Still here?', 'You know where the ground is. You have been there.', 'Shall we do the same again?', 'I hoped that it would be you.', 'They have put more sand down since last time. For you.', 'You get up well. I will say that for you.'],
  won: ['I have not forgotten.', 'I have learned something since then.', 'This time I ate first.', 'Let us see it again, then.', 'I asked for you. By name.', 'I have been looking forward to this, and dreading it.'],
  back: ['> I have had time to think.', '> Not today.', '> Come on, then.', '> Once was enough.', '> I remember all of it.', '> Same sand. Different day.'],
};
const cut = s => s.split('|').map(x => x.trim()).filter(Boolean).map(x => x[0] === '>' ? { me: 1, t: x.slice(1).trim() } : x[0] === '<' ? { me: 2, t: x.slice(1).trim() } : { me: 0, t: x });
export const SAY = {}, ARM = {}, LINK = {};
{ let m = null; for (const l of men.trim().split('\n')) { if (l[0] === '=') m = SAY[l.slice(2).trim()] = {}; else m[l[0]] = cut(l.slice(2)); } }
for (const l of ARMS.trim().split('\n')) { const i = l.indexOf('|'); ARM[l.slice(0, i)] = l.slice(i + 1); }
for (const l of LINKS.trim().split('\n')) { const [a, b, k, t] = l.split('|'); (LINK[a] ||= []).push({ b, k, t }); }
// a man you buried once, met again (the legends do not mind)
export const GHOST = ['You buried me. I want to say that it was quite well done.', 'I remember you. You were the last thing I saw.', 'Nobody told you? We do not stay down. It is in the poems.', 'You closed my eyes for me. That was decent of you.', 'It did not take. As you see.'];
// the man they send when the one you killed cannot come. {n} is the dead man
export const HEIR = ['They gave me the bed of {n}. It is still warm. | > Then keep it warm. | I mean to sleep in it tonight.', '{n} taught me everything I know. | > It was not enough for him. | He did not know about you. I do.', 'You know who used to stand here. | > {n}. | He owed me money. Now you owe it.', 'I drew the short straw. {n} drew it last time. | > You could draw again. | They only had the one straw.', 'I am wearing the greaves of {n}. | > They did not help him. | No. But nobody has looked at my knees all day.', '{n} had a joke about you. | > Tell it. | I do not think he had finished it.'];
export const HEIRS = { s: ['He told me that you would not. He was dead, so I did not believe him.', 'I shall give that bed back.'], k: ['Somebody else will want the bed, then.', 'Tell the next one to bring his own greaves.'], c: ['You are nearly done. Whoever comes after me will have you.', 'So that is how he felt. Close.'], l: ['That was for {n}. No. It was for me.', 'They can stop asking about {n} now!'] };
// he saw you last time with something else in your hands
export const CHANGED = ['You were a {o} last time. Can you not make up your mind?', 'A {n} now? I had only just got used to the other one.', 'New kit. Same man inside it, though.', 'Last time you came as a {o}. Did they want it back?', 'Dressed as a {n}. I have fought better ones this week.'];
