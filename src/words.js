// Everything two men say to each other across the sand. One entry for every man you can meet. A line that starts with > is yours.
// o: the first time you meet. x: the same, if you killed his friend. r: you beat him and let him live. b: he has beaten you. c: you win with almost nothing left. s: you spare him. k: you do not. l: he wins.
// The rule for all of it: say what he wants to do to you, or what he is afraid of. Short. Nobody is clever with a sword in front of his face. Every answer answers. The last line of o has to stand on its own.
const men = `
= Sabinus
o I have trained for this every morning for a year. | > Then you know how to die in good order. | I know nine ways to kill you. Pick one.
r You should have finished me. | > I can still do it. | Then do it. I am done being ashamed.
b You bled out of your mouth last time. I still see it. | > Look closely. This time it is yours.
c You are nearly dead. One more cut. One more, and I had you.
s I thought I would be braver than this. Thank you.
k Do it fast. Please. Do it fast.
l I did it. I killed a man. Oh, gods, I did it.
= Philoktetes
o They cut the slow ones up for the lions. I am never slow. | > You limp. | And every man who laughed at it is in the ground.
r I still have your scar. I press on it at night to stay angry. | > I will give you another. | Come and catch me, then.
b I opened you from hip to rib last time. | > And I am standing here. | This time I will go deeper.
c Your legs are shaking. So are mine. I was so close.
s Do not help me up. I can walk. I can walk.
k Not on my knees. Let me stand up. Let me stand up!
l One good leg. ONE! And look at him!
= Atticus
o Four men stood where you are standing. I buried all four. | > I am not here to be buried. | Nobody ever is. Dig in, boy. I am going to break you.
r You put me on my knees in front of my own town. | > You got up again. | I got up to kill you.
b I beat you half to death. What did you come back for? | > The other half. | Then you will get it.
c Look at you. Held together with blood. And still you put me down.
s My town just watched me beg. You should have killed me.
k Nine years on this sand. Put it in deep. Do not saw at me.
l CAPUA! THIS IS WHAT COMES OF CHALLENGING ME!
= Oceanus
o I have drowned men in water this deep. It only takes a hand on the neck. | > There is no water here. | There will be blood. It works just as well.
r You held me down, and then you let go. Nobody lets go. | > I did. | It was a mistake. I never do.
b I felt your ribs go last time. All on one side. | > They healed. | Good. I like the sound they make.
c You should be dead. I hit you with everything that I had.
s I was ready. Now I have to live with it.
k At last. At last it is quiet.
l Stay down. Stay down, and it stops hurting.
= Crescens
o I am going to net you like a pig and stick you like one. | > You talk to pigs a lot? | Only while they squeal. You will.
r I lay in my own blood for you, in front of every woman in this town. | > They have seen worse. | They are about to.
b I had three points in your gut, and I twisted. You remember? | > Every night. | Then you know what is coming.
c You are leaking from everywhere. How are you still up? How?
s Alive. I am alive! I am never going to do this again.
k Not the face. Please. Not the face.
l Did you hear him? Like a pig. I TOLD you. Like a pig!
= Hilarus
o I have done this for twenty-five years. Do you know what that means? | > That you are old. | That everyone else who started with me is dead.
r A young man would have quit after what you did to me. | > You should have. | I have nothing else. So come here and earn it.
b You made one mistake last time. It nearly cost you an arm. | > I will not make it again. | You will make a new one. They always do.
c You took my best, and you are still breathing. I have no more to give.
s Twenty-five years. And I still want to live. Would you believe that?
k In behind the collarbone. Straight down. Do it properly, boy.
l Learn it, all of you. That is what a mistake looks like.
= L. Raecius Felix
o Nobody forced me to come here. I came because I like it. | > You like being cut? | I like cutting back.
r I am rich. I could have stayed at home. I came back for you. | > Then you paid to die. | One of us did.
b Hit me again. Go on. You remember what it cost you. | > I remember. I will hit harder. | So will I.
c Every cut you gave me I gave you back. How are you standing?
s I was free. I could have been at home. What was I doing?
k I chose this. Nobody made me. I chose this.
l Hit me, and I hit you. Look at him! Look what it did to him!
= Celadus
o They want something to scream about tonight. I will open you up slowly. | > You will scream first. | Then make me, if you can.
r You spoiled my face. | > It is an improvement. | I am going to peel yours off.
b You fell so beautifully. All that blood on the white sand. | > I am going to paint with yours.
c Look at us. Ruined. The pair of us. They have never loved me more.
s They are still shouting my name. Even now. Do you hear it?
k Turn me towards them. Let them see me go.
l Again! Shout it again! WHO KILLED HIM?
= Pardus
o You are breathing too fast. I could hear you from the tunnel. | > Come and stop me, then. | I will. You will not hear that part.
r I had teeth marks in my own arm, so as not to scream when they stitched me. | > You should have screamed. | You will.
b I had you by the throat. I felt it beat. | > It is still beating. | Not for long.
c Cut to pieces, and you still bite. You are an animal. Good.
s Do not touch me. Do not touch me. I am going.
k The throat. Quick. The way I would have done it.
l Still warm. They always look surprised.
= Aiax
o Your collarbone. Left side. One blow, down to the lung. | > You will need more than one. | I have never needed two.
r I missed you by a finger. I have thought of nothing else. | > You will miss again. | I do not miss the same man twice.
b I heard you crack last time. | > I mended. | Broken things break again. In the same place.
c I hit you hard enough to split stone. Why are you not split?
s My hands are shaking. They have never done that before.
k Put it where I showed you. Left side. All the way down.
l There. Right down the middle.
= Glaucus
o Six cuts. That is how long you have. | > I will stop you after one. | Two of them are for your hands. So you cannot hold it all in.
r I counted what you did to me. Eleven stitches. | > I can add to it. | I am going to give you twenty.
b You were still crawling after the sixth. | > I am not crawling now. | Give it a moment.
c I cut you, and cut you, and cut you. Why do you not fall?
s I am all right. I am all right. Is that all mine? All that blood?
k How many is this? How many did you need for me?
l Six! And he comes apart like meat!
= Invictus
o Nobody has touched me in ten years. | > I will put my whole hand in you. | Then come close. That is where they all die.
r You put a hole in me. The first one. | > There is room for more. | I am going to feel this one. So are you.
b You got nearer than the others. You died nearer, too. | > I did not die. | I can see that. I will take more care.
c You are full of holes. And you still walked up to me.
s Ten years. So this is what it feels like. It hurts. It hurts so much.
k Hold on to me while you do it. Nobody ever has.
l Pull it out of him. I need it for the next one.
= Vercatus
o I am going to run you into that wall and keep pushing. | > I will still be there when you stop. | On the wall. Yes.
r You left me lying in my own teeth. | > You still have some. | I am going to take all of yours.
b I went right over you last time. I felt you under my feet. | > I felt you slip. | It was your blood I slipped in.
c You are standing in a puddle of yourself. Fall down! Fall DOWN!
s I cannot feel my hand. Did I let go? I let go.
k Hit me from the front. I never turned my back on anyone.
l Broken. All the way through. Can you hear it? He is still trying to breathe.
= Tigris
o Please do not cut me. I do bad things when I am cut. | > I have to cut you. | Then I am sorry for what is going to happen to you.
r They told me what I did to the last man. I was sick. | > You did nothing to me. | I know. I am afraid you will make me try again.
b They had to pull me off you. Four of them. | > I remember your face. | I do not. That is what frightens me.
c Is that my work? All of that? Oh, no. Oh, no.
s It is over? I can stop? Thank you. Thank you.
k Yes. Before I come back. Do it now.
l MORE! GIVE ME MORE OF HIM!
= Danaus
o I watched you kill. I can do it better. | > Show me. | You will die of your own best cut.
r I have practised you for a month. The way you walk. The way you bleed. | > Do me winning. | I would rather do you begging.
b You made a noise last time. Shall I do it for them? | > Do it. They will need it to remember you by.
c You had one that I never saw. Half dead, and you had one left.
s I have no joke for this. I have nothing.
k This one is my own. Nobody else's. This is what I sound like.
l Listen. This is him. This is the noise he made!
= Epona's Son
o I was put on a horse before I could walk. I have ridden over better men than you. | > Where is your horse now? | I do not need it for you. I only need the ground to run on.
r You broke two of my ribs. I ride with them broken. | > Then two more will not matter. | Run. It is better when they run.
b I felt you go under. It was like riding over a sack. | > The sack is standing up.
c Trampled flat, and you get up. What are you made of?
s I will go home now. I will go home, and I will never tell them.
k Face me to the east. Then do it.
l TARANIS! HE IS YOURS! TAKE HIM!
= Cunobarrus
o I am going to put my hands on you. That is all. That is enough. | > You will lose them. | I only need one for a neck.
r You cut me to get away. You had to cut me to the bone. | > I will do it again. | I still did not let go. Remember that?
b I felt something give in your back. | > It still hurts. | Come here. I will finish it.
c I had you round the neck. I had you. You should be dead.
s Nobody ever got out before. Nobody.
k I am not going to close my eyes. Look at me.
l You see? You only have to hold on until they stop.
= Verica
o My family ruled here before Rome could spell it. | > And now you fight for bread. | I fight to see one of you bleed on my land.
r I knelt to you. My grandfather died so that he would not have to. | > You are alive. | That is what I cannot forgive you.
b You died like a slave. | > I am still here. | Then I will do it again, and you can do it like a man.
c Bleeding like that, and you still do not kneel. I would have followed you.
s A king spared by a slave. Do not tell anyone. Please.
k I do not kneel for this. You will have to reach up.
l This is still MY LAND!
= Lupus
o Run, if you want. I do not mind. | > I am not going to run. | Good. You will only die tired.
r I followed your blood on the road. For days. | > You found me. | I always do.
b You ran out before I did. Everything does. | > I have more in me now. | Then it will take longer. That is all.
c You are empty. I can hear it. There is nothing in you, and you did not stop.
s So that is what the deer sees.
k I am not going to run. Do it.
l It is over. Stop kicking. It is over.
= Mordax
o Meat. | > Come and carve it. | Slowly.
r You left me one eye. | > It was the good one. | I only need one to find your throat.
b I have a piece of you at home. | > I have come to get it back. | Bring more.
c Cut to ribbons. And still on the hook. Why will you not die?
s Do not look at me. Get away from me.
k Good. Now cut.
l Hang him up. Let him drip.
= Cassius
o Twenty years in the Tenth. Do you know how many of you I have stepped over? | > You have not stepped over me. | You are in the way. That is all that you are.
r I have been cut by better men than you. None of them left me alive. | > I can correct that. | Shield up, then. I am coming straight through you.
b You broke. Everybody breaks. It takes less than they think. | > I am whole now. | Let us see for how long.
c I would have put you in my own line. Half dead, and you held.
s The legion never leaves a man alive behind it. Learn that.
k Under the jaw, and up. That is how we did it for our own.
l Finished. Next man.
= Baeticus
o A bull opened me from here to here. I got up. What have you got? | > A sword. | It had two.
r You went through me like a horn. I was sick with it for a month. | > And you came back. | Of course I came back! What else is there?
b I hit you so hard that your sandals came off. | > I have tied them on. | It will not help.
c You are gored. You are gored, and you are STANDING. Beautiful!
s Ha. Ha! I lived through the bull, and I lived through you.
k Between the shoulders. Like the bull. Do it right.
l Right through him! Did you feel the ground shake?
= Mansuetus
o I will not start this. | > I will. | Then your blood is your own fault. All of it.
r I asked the goddess why you let me live. She did not answer. | > Ask me. | No. I will find out with the sword.
b You came at me angry. You died angry. | > I am not angry today. | Then I shall be sorry about it.
c I waited for you to fall down by yourself. You did not. I waited too long.
s She kept her promise. Go away now. Please.
k I had two more years than I asked for. Go on.
l You could have stood still. You could just have stood still.
= Ferox
o They have not fed her for three days. The loser goes in. | > Then she will like the taste of you. | She knows me. She does not know you.
r You had my blood in your mouth. I saw you spit it out. | > It tasted like fear. | Come and taste it again.
b You cried when I got my teeth in. | > You will not get that close. | I am already close.
c Hurt. All over. Like me. Now you know.
s NO! Not alive! Do not leave me alive!
k Give me to her afterwards. She must be hungry.
l OPEN THE CAGE! HE IS READY!
= Barcas
o You put the net over them, and you hit them until they stop. It is the same with men. | > Fish do not hit back. | You have never met a big one.
r You cut yourself out and took a piece of me with you. | > It was not much of a piece. | I want it back.
b You drowned on dry land. I have never seen that before. | > I learned to breathe. | Not with a spear in your lung.
c Three holes in you, and you pull ME in. What a catch.
s Cut the rope. Cut it. I am tangled in my own rope.
k Hit me on the head. You always hit them on the head first.
l Got him! Look at him flap!
= Garamas
o My people leave the dead out. The birds do the rest. | > There are birds here as well. | Yes. I have been looking at them. They have been looking at you.
r You showed me the inside of my own arm. | > There is more in there. | You talk. The desert waits.
b I walked round you while you bled. You could not even turn your head. | > I can turn it now. | Watch me, then. It will not help.
c Dry. You are dry. There is no blood left in you. How do you walk?
s I am going to drink something. And then I am going to weep.
k Do not bury me. Leave me where the sun is.
l Leave him there. Leave him for the birds.
= Masinissa
o I can hear your heart. It is too fast. | > It is ready. | It is going to stop. I will tell you when.
r You broke my time. Nobody had ever broken it. | > I broke your nose as well. | I am going to beat on you until you sound right.
b You hit the ground, and I heard nothing after that. Nothing at all. | > Listen now. | I am listening. You are afraid.
c It is hardly beating. I can hear it from here. And it beat me.
s It is still going. My heart. Listen to it. Listen!
k On the beat. Now. No. Now.
l Listen. There. It has stopped.
= Mavortius
o They killed my brother here. On this spot. It took all day. | > I did not do it. | No. But you are the one who is here.
r You did not even move me. You cut me down where I stood. | > It took a while. | It will take longer this time. For you.
b You broke your sword on me. Then I broke you. | > I brought another sword. | I will break that one, too.
c Go on. Hit me. You have no strength left, and it was still enough.
s Why should I live? He did not. Tell me why I should live!
k Here. Here, where he fell. Good.
l That is for him. THAT IS FOR HIM!
= Serapion
o The big vein in the thigh. You will have two minutes. | > You will have less. | I have seen inside a lot of brave men. It all looks the same.
r You missed the liver by the width of a finger. I looked. | > I will aim better. | I will not have to. I know where everything is.
b You ought to have died of that. I put it exactly where I meant to. | > Then you are not very good. | Hold still, and I will show you.
c You have lost too much. You should be cold by now. What is keeping you up?
s Press on it. Harder. Hard. I want to live. Press on it!
k Left of the breastbone. Third rib. It is quick there. Please.
l A minute and a half. He was stronger than he looked.
= Ammonius
o I have money on you dying before the crowd sits down. | > You will lose it. | I never bet on something that I do not mean to do myself.
r You cost me a year's money and two fingers. | > You have eight left. | I only need one good hand for this.
b You believed my shoulder. It is the last thing that they all believe. | > I will watch the blade. | Which one?
c You had nothing left. Nothing! And you did not bluff.
s You are not joking? I can go? I can really go?
k No trick. I swear it. There is no trick this time. Wait
l PAY ME! He is dead! All of you, PAY ME!
= Urbicus
o When you beat a man, kill him. It is on the tomb of the man I am named after. | > He is dead. | Because he did not do it. I will.
r You let me live. My name says that is a mistake. | > Then prove it. | That is why I am here.
b I should have cut your head off while you were lying there. | > You should have. | I will not wait to be asked this time.
c Finish it! You beat me. Do not stand there and bleed. Finish it!
s You fool. You poor fool. I would never have done it for you.
k Good. That is right. That is how it should be done.
l Kill whoever you defeat! IT IS CARVED IN STONE!
= Ptolemaeus
o My grandfather had men like you fed to crocodiles. For fun, at dinner. | > Then where is his kingdom? | Dead. Like everyone who has walked onto this spear.
r I have told them all that you died. Do not make me a liar. | > You lied. | Then I had better make it true.
b I put it in at the navel, and it came out between your shoulders. | > You missed. | I never miss. I only take longer over some of them.
c No lies. You should be dead. I put it right through you.
s I will say that I let you win. Let me say that. It is all I have.
k No stories. I am just a frightened man. Do it quickly.
l And THAT is a true story!
= Palumbus
o They say it is like a dance when I do it. | > And when they die? | That is the only part where they do not keep up.
r You cut my leg. My leg! Do you know what that is to me? | > You are standing on it. | It hurts at every step. I am going to give that to you.
b I took you to pieces, and you never even turned round. | > I am facing you now. | For a moment.
c Half your blood is on the ground, and you still caught me. I was never caught before.
s I cannot feel my foot. Tell me that it is still there.
k Not the legs. Anywhere else. Not the legs.
l Look at my feet. Not a drop on them. Not one drop!
= Nikostratos
o My brothers beat me every day until I learned not to be there. | > I hit harder than your brothers. | They thought so, too.
r You broke my nose. | > It suits you. | I am going to push yours out through the back of your head.
b You swung at the air until you could not lift your arm. Then I took it off you. | > I still have it. | Swing it, then.
c I got out of the way of everything. Everything but that. How could you still do that?
s Straight. Tell me that my nose is still straight.
k I will not dodge it. Go on. I am too tired.
l All that muscle. And he only ever hit the wind.
= Dexiphanes
o You will block the first one. Then you will look down, and there will be a sword in you. | > I will be looking at you. | You will be looking at the wrong hand.
r I have a hole under my arm that whistles when I breathe. | > I put it there. | I am going to make you whistle.
b You stopped one. I had two. | > I can count now. | So can I. One. Two. Dead.
c You took the second one, and you walked in along the blade. Who does that?
s I have no words. I had thousands of them. I only want to go home.
k One blow. No tricks. That is all I ask.
l You see? There were two. There were always two.
= Euxenius
o I have died four hundred times on a stage. Tonight is your turn, and it is real. | > You will not get up from this one. | Nor will you. But they will clap for mine.
r They wept for me when you cut me down. Real tears. It was the best night of my life. | > I will give you another. | No. Tonight they weep for you.
b You died badly. No feeling. All that crawling. | > I will die better. | Tonight, yes.
c That is real blood. That is all real. And you are still on your feet.
s Stop clapping. Please. It hurts. It really hurts.
k It is not like the plays. It is not like the plays at all.
l DEAD! And this one is not getting up to bow!
= Carpus
o You cannot see me down here, can you? You will feel me. | > I will step on you. | Then lift up your foot. There is a big vein in there.
r You threw me across the ring. I had sand in the bone. | > You are small. It is easy. | Small things get in. That is how they kill you.
b I was in under your ribs before you looked down. | > I am looking down now. | Look harder. I am already in.
c You are cut to the bone, and you are still so HEAVY.
s My mother is up there. Do not let her see me cry.
k My mother is up there. Turn me round. Turn me round first!
l I got him! The big one! MOTHER, I GOT HIM!
= Triumphus
o Forty men. I was not even angry with any of them. | > And with me? | Hurt me, and we will find out.
r You woke me up. It has been years since anybody woke me up. | > You bled on me. | I am wide awake now. You will not like it.
b Forty-one. I do not remember your face. I remember that you begged. | > I never begged. | Then you will tonight.
c Now. NOW I feel it. And I have nothing left. Damn you.
s I was born under these seats. I thought that I would die here. Not yet, then.
k Forty wins. It only takes one. Go on.
l Forty-one. Somebody drag him out. I am going back to sleep.
= Priscus
o Nobody has ever got through this shield. | > I will go through you. | You are welcome to break yourself on it.
r You got through. Verus said that it could not be done. | > He was wrong. | It will not happen twice.
b You beat on me until your hands bled. Then I hit you once. | > Hit me again. | I will.
c You have nothing left. No blood. No breath. And I could not hold you off.
s Do not tell Verus that I shook.
k He will come for you. He will not stop. I am sorry for you.
l Stay behind the shield, I said. Nobody listens.
= Verus
o Fifty thousand people came here to watch one of us die. | > They came for you. | No. They came for whoever is left. That will be me.
x You killed Priscus. Twenty years I stood next to that man. | > He held to the end. | I am going to cut you until I cannot lift my arm any more.
r You had me beaten, and you stepped back. I lie awake with it. | > I can still end it. | One of us will. Tonight. No more stepping back.
b I put you down so hard that the box stood up. | > I got up again. | Then I did not hit you hard enough.
c Look at you. Look what I did to you. And I am the one on his knees.
s They want to see me die, and you will not give it to them. Listen to them howl.
k I am ready. Look at me when you do it. Right at me.
l ROME! HE GAVE YOU EVERYTHING! NOW SHOUT FOR HIM!
= attilius
o My first fight was against a man with twelve wins. I took his helmet off his head and made him ask for his life. | > I do not ask. | They all say that. He had said it, too.
r Everybody told me that I was lucky. Then you came. | > You were lucky. | Then let us see how much of it is left.
b You were better than me. I still put you in the dirt. | > Once. | It only has to happen once.
c You are half dead, and I still could not do it. I could not do it.
s Get me up. Let me walk. I want to walk out of here.
k I signed up for this. I wanted this. Oh, I do not want this.
l THAT IS HOW YOU DO IT! WHO ELSE THINKS THAT I WAS LUCKY?
= ostorius
o Fifty-one. I can tell from your feet how you will die. | > How? | Backwards. With your shield too low.
r You did something I had never seen. I have thought about it ever since. | > I have more. | You had one chance to surprise me.
b I killed you with your own habit. You still have it. | > Which one? | You will see it at the end.
c Fifty-one men, and not one of them would have got up from that.
s I am too old to be this grateful. Go.
k No surprises. I always knew that it would look like this.
l Fifty-two. Low shield. They never learn.
= petraites
o They put me on cups. Do you know what is under my foot on every one of them? | > A dead man. | They have left a space for your face.
r There is a crack in me since you. Glass does not mend. | > Then I will break you. | You will cut your hands to the bone doing it.
b They sell you now. Lying on your back. | > They will need a new cup. | They will need a new you.
c You are painted red from head to foot. And they are shouting for YOU.
s They saw me beg. Every one of them. Break the cups.
k Make it look good. They will be drinking out of it for a hundred years.
l LOOK AT ME! That is how you will remember it!
= columbus
o I won. And the emperor had poison rubbed into the cut. | > I am not the emperor. | No. You are what he left me to be angry with.
r It burned for days, what you gave me. I have had worse. | > You will have worse. | Not from a man. Never from a man.
b You died clean. Do you know how much I envied you? | > I am still alive. | Then it is my turn to be kind again.
c You are dying of ten cuts. I died of one. And you are still in front of me.
s You put nothing in it? Swear it. Swear that you put nothing in it!
k Only iron. Only iron. Good.
l KEEP THE DOCTORS AWAY FROM ME! I WON!
= spiculus
o Nero wanted me to kill him. At the end. He was crying for me. | > Did you go? | No. But I have never said no to anybody since.
r You let me live. He never let anybody live. It was easier. | > For whom? | For the man with the sword. As you are about to find out.
b I put it in, and I held you while you went. I do that for the good ones. | > Hold somebody else. | There is only you.
c Bleed any more, and there will be nothing left of you. I have killed men for less than you have lost.
s I did not deserve that. I never went when he called.
k This is what he wanted from me. Now I see. It is not so much to ask.
l He did not cry out. I respected that. I killed him anyway.
= carpophorus
o Twenty animals in one day. Every one of them wanted to live more than you do. | > None of them had a sword. | They had more than that. And I put my hand down their throats.
r You are the only thing that ever hurt me and walked away. | > I did not walk far. | No. I have been following you.
b I looked in your eyes when you went down. Bears are braver. | > Look again. | I will. From very close.
c Wounded. That is when they kill you. I knew it. I KNEW it!
s You do not let a hurt animal live. It comes back. It always comes back.
k Behind the ear. In and up. That is how you do it kindly.
l SKIN HIM!
= asteropaeus
o A hundred and seven. I remember how every one of them sounded. | > You will not hear me. | A hundred and seven of them said that.
r You ruined the number. A hundred and seven, and one that I lost. | > Say it aloud. | I am going to cut it out of you.
b You were an easy one. I did you before the meat was cooked. | > I am harder now. | Everybody is. For a while.
c A hundred and seven dead men, and you will not be one more of them. WHY?
s Do not put that in the count. Please. Do not put it in.
k So this is what I did to them. A hundred and seven times.
l A HUNDRED AND EIGHT!
= hermes
o I will kill you with the spear. If that bores me, I will use the net, and then the sword. | > And when you run out? | Nobody has lasted long enough to see it.
r You beat all three of me. I have not slept since. | > There is one of you left. | He is the worst of them.
b The third weapon was only for the pleasure of it. You were already dead. | > You should have checked. | Tonight I will check.
c Spear, net and sword. You took all of them in the body. You are still COMING.
s Hermes does not beg. That was somebody else. You did not hear it.
k Hermes. Say it when you do it. Say my name.
l HERMES! HERMES! HERMES! SAY IT!
= pacideianus
o I hate you. I am going to let you hit me in the face, and then I am going to put this in your gut. | > You will not live to do it. | I will be dead ten breaths after you. That is enough for me.
r I have hated you every day. It is the only thing that kept me alive. | > Then I will let you rest. | You first. In the gut. All the way up.
b I told you what I was going to do. And then I did it. | > You are telling me again. | Yes. In the face, and then the gut.
c In the face! You took it in the FACE to get to me! You hate me as well!
s I will kill you for this. I swear it. I will find you, and I will kill you.
k Good. Hate me when you do it. Do not you dare feel sorry.
l IN THE GUT! I TOLD HIM! I TOLD HIM TO HIS FACE!
= verus
o Priscus and I beat on each other for a whole day. Neither would fall. | > One of you will today. | You will have to kill us both. We do not know how to stop.
p Priscus and I beat on each other for a whole day. Neither would fall. | > One of you will today. | < Then you had better be able to kill us both. | We do not know how to stop.
r You beat us both. In twenty years nobody has done that. | > I can do it again. | Not without bleeding for it.
b We carried you out ourselves. You weighed nothing. There was so little left in you. | > Carry him this time.
c You held each other up. Both dying, and you held each other up. That was us.
s We are both still breathing? Both of us? Then you can have your win.
k Kill me first. Do not let him have to watch.
l Priscus! Are you hurt? Is that your blood? Is that YOUR blood?
= priscus
o There are two of us. | > I can count. | Good. Then you know which way this goes.
r You went through my shield last time. My arm never healed. | > Use the other one. | I am going to.
b Stay close to your friend. Dying alone is worse. | > Nobody is dying alone. | No. We will see to that.
c On your knees, both of you, and both of you got up. I could not have done it.
s Him, too? You are letting him live, too? Then I thank you.
k Is he dead? Tell me that he went first. He was afraid to go last.
l Put it down, Verus. They are dead. You can put it down.
= crixus
o Three hundred Romans had to kill each other on my grave. How many will they kill for you? | > I am not in it yet. | YOU WILL BE!
r You are still in chains! You beat me, and you are still in chains! | > I am not finished yet. | THEN BREAK THEM! Or I will break you!
b I went through you like a door! | > I am still standing in it. | THEN I WILL TAKE THE WALL AS WELL!
c You came straight at me with your guts hanging out! YES! That is how you fight Rome!
s Up. Get me up. A man like me does not lie down for them.
k Come on! From the front! LOOK AT ME!
l GET UP! DO NOT DIE FOR THEM! GET UP!
= flamma
o Four times they gave me my freedom. Four times I threw it back at them. | > Why? | Because out there I never got to do this.
r You beat me, and I felt alive for a month. Do it again. | > You will not live through it. | Then it will be the best one of all.
b You could have been free by now. You are lying here instead. | > I am not lying down. | Give me a little time.
c Do you feel that? Nearly dead, and you have never been so awake. That is why I stay.
s Alive again. Damn it. Give me that sword. I am not done.
k No wooden sword. The iron one. Yes. That is how I want it.
l AGAIN! SEND ME ANOTHER ONE! AGAIN!
= commodus
o You are allowed to hit me. Nobody has ever done it twice. | > I only need once. | I have had men skinned for less than that. Kneel.
r You touched me. I had your guards killed for letting it happen. | > Guards will not help you. | I AM HERCULES! I DO NOT NEED HELP!
b I cut the heads off birds for fun. You were less trouble. | > I had a wooden sword. | You always will have.
c You are bleeding on ME! LIE DOWN! WHY DO YOU NOT LIE DOWN?
s You cannot spare ME! I spare YOU! I SPARE YOU!
k You cannot. I am a god. You cannot. I am a
l KNEEL! ALL OF YOU! KNEEL!
= bato
o He made me fight three in one day. The first two are over there, under the cloth. | > I am sorry. | Do not be. You are the third.
r You put me down, and he was angry. He wanted to see me die slowly. | > I can be quick. | So can I. I am so tired. Let us be quick.
b You were fresh. I had two men's blood on me. And you still died. | > You were better. | I was more afraid.
c You kept getting up. That is what they made me do. Get up. Get up. Get up.
s He will only send for another one. You should have let me rest.
k Yes. Now. Before he thinks of something else.
l THREE! IS THAT ENOUGH FOR YOU? IS THAT ENOUGH?
= spartacus
o They bought you. They branded you. And you kill for them? | > I kill to live. | So did I. Then I started to kill THEM.
r You beat me, and they locked you up again that same night. | > I know. | Then why am I the one that you are fighting?
b I did not want to kill you. You would not stop. | > I still will not. | Good. Then there is hope for you.
c Half dead, and still coming. Give me a hundred like you, and I will burn Rome down.
s Look up at them. Look how few they are. Remember it.
k They will never find my body. Go on. Free me.
l Do not cheer! HE WAS ONE OF US!
`;
// what he thinks of the way you are armed: his class, then yours
const ARMS = `
murmillo murmillo|Two big shields. I will just have to hit yours until your arm breaks.
murmillo thraex|You will have to come close with that little hook. I will be waiting.
murmillo hoplomachus|Once I am past the point of that spear, you are dead.
murmillo secutor|I am going to beat on that egg until your ears bleed.
murmillo retiarius|No helmet. No shield. I only have to hit you once.
murmillo dimachaerus|Two swords, and nothing to hide behind. I will cut you in half.
murmillo provocator|That little plate covers your heart. I will take the rest.
murmillo scissor|I will take that iron arm off you and feed it to you.
thraex murmillo|You cannot hide behind that. My sword bends. Your back does not.
thraex thraex|The same sword. One of us is going to feel what it does.
thraex hoplomachus|I will be inside that spear before you have finished blinking.
thraex secutor|Those two little eyeholes. This fits right in.
thraex retiarius|Throw it. Throw it and miss. Then you are mine.
thraex dimachaerus|I will take your left hand first. Then we are even.
thraex provocator|There is no armour on your back. I looked.
thraex scissor|I will open you up before you can hook anything.
hoplomachus murmillo|You will have a hole in your foot before you take three steps.
hoplomachus thraex|You need to touch me. I do not need to be near you.
hoplomachus hoplomachus|Whoever blinks gets it through the neck.
hoplomachus secutor|You cannot see much in there. You will not see this.
hoplomachus retiarius|Throw your net. I will put this through your belly while you do it.
hoplomachus dimachaerus|Two short swords. You will die at the end of my spear with both of them clean.
hoplomachus provocator|Iron on your chest. So I will take the throat.
hoplomachus scissor|Reach for me with that. I dare you.
secutor murmillo|You are carrying half a house. I will wait until you are tired, and then I will gut you.
secutor thraex|Hook all you want. There is nothing on me to hold on to.
secutor hoplomachus|Your point slides off. My sword will not slide off you.
secutor secutor|Two of us. In the dark. Whoever runs out of air dies.
secutor retiarius|I was made to kill you. There is no other reason for this helmet.
secutor dimachaerus|Hit the helmet. Go on. I will be busy with your guts.
secutor provocator|I am going to walk you down until you have no ground left.
secutor scissor|You were made to kill net men. I was made to kill everybody.
retiarius murmillo|You will be so heavy when you are lying down in my net.
retiarius thraex|You will be tied up and bleeding before you reach me.
retiarius hoplomachus|One point. I have three. All of them go in.
retiarius secutor|They made you to hunt me. Come and see how the last one died.
retiarius retiarius|You know what it feels like when it goes in and will not come out.
retiarius dimachaerus|I will wrap up both of your swords, and then I will take my time.
retiarius provocator|You will be on your back in my net with your chest open.
retiarius scissor|Cut the net. I will be sticking you while you do.
dimachaerus murmillo|You can stop one of them. Which one?
dimachaerus thraex|I will cut you twice for every time that you try.
dimachaerus hoplomachus|You get one thrust. After that I am inside your ribs.
dimachaerus secutor|I will peel you out of that helmet.
dimachaerus retiarius|Throw it. Then I will cut off the hand that threw it.
dimachaerus dimachaerus|Four blades and no shields. There will not be much left of either of us.
dimachaerus provocator|Your front is covered. I will be behind you.
dimachaerus scissor|You have one good arm. I am going to take it.
provocator murmillo|I have stood in the line against bigger men than you. They are dead.
provocator thraex|Come round my shield. Everyone does. They all die on the same spot.
provocator hoplomachus|I have walked through spears before. It hurts. Then you die.
provocator secutor|You will need air soon. I will not let you have any.
provocator retiarius|I will not chase you. I will stand here until you have to come to me.
provocator dimachaerus|Two swords, no armour. I only need to be right once.
provocator provocator|The same armour. So it comes down to who wants it more. I want it more.
provocator scissor|You will hook my shield. And I will be waiting behind it.
scissor murmillo|I will pull that shield off you, and your arm with it.
scissor thraex|Your hook cuts. Mine holds on.
scissor hoplomachus|I will pull you in by your own spear.
scissor secutor|I will open that helmet like a mussel.
scissor retiarius|I have cut nine nets off dead men. Yours is the tenth.
scissor dimachaerus|I will hold one sword and break the arm behind it.
scissor provocator|I will cut the straps, and then I will cut you.
scissor scissor|We will both be holding on. Only one of us will let go.
`;
// what he has heard about somebody you met before him. k: you killed that man. s: you let him live. You answer, and then he says what he is going to do about it
const LINKS = `
Atticus|Sabinus|s|You let Sabinus live. He thinks that you are soft.
Atticus|Sabinus|k|You killed Sabinus. He was nineteen.
Oceanus|Atticus|s|Atticus told me not to be too hard on you.
Oceanus|Atticus|k|Atticus kept men away from me for nine years. You killed him.
Hilarus|Crescens|k|Crescens was a fool. He was also my friend.
L. Raecius Felix|Hilarus|s|Hilarus says that you had him, and you let him go.
L. Raecius Felix|Hilarus|k|You killed Hilarus. He taught half this town to hold a sword.
Celadus|Crescens|s|Crescens still cries when somebody says your name.
Celadus|Crescens|k|You killed Crescens. The whole town heard him go.
Celadus|L. Raecius Felix|k|Felix is dead. His dog is still sitting outside his door.
Glaucus|Aiax|k|Aiax is dead. He never hurt anything that he was not paid to hurt.
Invictus|Glaucus|s|Glaucus wakes up screaming. I can hear him through the wall.
Invictus|Glaucus|k|It is quiet on the other side of my wall now. You did that.
Danaus|Tigris|s|You had Tigris on his knees, and you stopped.
Danaus|Tigris|k|You killed Tigris. He used to say sorry to the horses.
Epona's Son|Danaus|s|Danaus still shakes. He cannot hold a cup.
Epona's Son|Danaus|k|You killed the mimic. They say that he did not make a joke of it.
Lupus|Cunobarrus|s|Cunobarrus says that you got out of his hands. Nobody gets out.
Lupus|Cunobarrus|k|You killed Cunobarrus. I found your trail the same night.
Lupus|Verica|k|You killed Verica. He was the last of them.
Mordax|Lupus|s|The wolf man ran from you.
Mordax|Lupus|k|You killed the wolf man. I heard him howl.
Mansuetus|Cassius|s|Cassius says that you do not break.
Mansuetus|Cassius|k|You killed Cassius. Twenty years of war, and then you.
Ferox|Mansuetus|s|You did not kill the quiet one. Why not?
Ferox|Mansuetus|k|The quiet one brought her meat. You killed him.
Masinissa|Barcas|s|Barcas is still coughing up what you did to him.
Masinissa|Barcas|k|They buried Barcas in his own net.
Mavortius|Garamas|s|You let the boy live. Nobody let my brother live.
Mavortius|Garamas|k|You killed the boy from the desert. He was twenty-one.
Mavortius|Masinissa|k|You killed the drummer. It is too quiet here now.
Ammonius|Serapion|s|Serapion says that you should have died of what he gave you.
Urbicus|Ammonius|s|You let Ammonius go. He has told everyone that you are weak.
Urbicus|Ammonius|k|Ammonius is dead. He owed me money.
Ptolemaeus|Urbicus|s|You spared Urbicus. He is ashamed to go home.
Ptolemaeus|Urbicus|k|Urbicus had a daughter. Five months old. You did not know that.
Dexiphanes|Nikostratos|s|I saw what you did to the boxer's face.
Dexiphanes|Palumbus|k|You killed the dancer. You cut him down in the middle of a step.
Euxenius|Dexiphanes|s|The poet cannot write any more. You took his hand.
Euxenius|Dexiphanes|k|You killed the poet. He was still talking when he hit the ground.
Euxenius|Palumbus|k|I watched the dancer die. You took your time over it.
Triumphus|Carpus|s|You spared little Carpus. He has nightmares about you.
Triumphus|Carpus|k|You killed little Carpus. In front of his mother.
Priscus|Triumphus|s|You left Triumphus alive. He says that he can feel it when it rains.
Priscus|Triumphus|k|Forty wins, and you left Triumphus face down in the sand.
Verus|Triumphus|k|Triumphus died on this spot. You are standing in it.
Verus|Priscus|s|You had Priscus under your sword, and you let him up.
ostorius|attilius|s|You let the boy live. He will be back for you.
petraites|attilius|s|You beat Attilius. So does everybody, in the end.
columbus|petraites|s|Petraites cannot look at himself any more. You did that.
spiculus|columbus|s|Columbus asked me to put something on my sword for you.
hermes|asteropaeus|s|Asteropaeus had a hundred and seven. You made him cry.
pacideianus|hermes|s|You beat Hermes. I wanted to do that.
flamma|bato|s|You left Bato alive. He asked you not to.
commodus|flamma|s|Flamma knelt to you. Nobody kneels to anyone but ME.
bato|commodus|s|You hit an emperor in the face. I would have given my life to see it.
spartacus|crixus|s|You beat Crixus, and you gave him your hand.
crixus|spartacus|s|Spartacus says that you should be one of us.
priscus|verus|s|You had Verus on his knees.
`;
// your answer to that. k: you killed that man. s: you did not
export const REPLY = { k: ['He came at me with a sword.', 'He died on his feet. You may not.', 'One of us had to die.', 'He knew what this was. So do you.', 'I remember. I remember all of them.'], s: ['Ask him what it was like.', 'He lives because I let him.', 'I was kind to him. I am not always kind.', 'He had fought well enough. Have you?'] };
// when the same man comes round again and you have both said your piece
export const AGAIN = {
  lost: ['You should have stayed down.', 'I have beaten you before. I know where you break.', 'You are bleeding already. I can smell it.', 'They will not let you walk away twice.', 'Last time I was in a good mood.', 'You get up well. I am going to cure you of it.'],
  won: ['I have had your sword in me. I am not afraid of it any more.', 'I still have your scar. Come here, and I will give it back.', 'One of us is not walking out this time.', 'I have dreamed about killing you.', 'I asked for you. By name.', 'You should have finished it.'],
  back: ['> Come and try, then.', '> Not today.', '> Then stop talking.', '> Finish it, if you can.', '> I will bury you here.', '> You will die on your knees.'],
};
const cut = s => s.split('|').map(x => x.trim()).filter(Boolean).map(x => x[0] === '>' ? { me: 1, t: x.slice(1).trim() } : x[0] === '<' ? { me: 2, t: x.slice(1).trim() } : { me: 0, t: x });
export const SAY = {}, ARM = {}, LINK = {};
{ let m = null; for (const l of men.trim().split('\n')) { if (l[0] === '=') m = SAY[l.slice(2).trim()] = {}; else m[l[0]] = cut(l.slice(2)); } }
for (const l of ARMS.trim().split('\n')) { const i = l.indexOf('|'); ARM[l.slice(0, i)] = l.slice(i + 1); }
for (const l of LINKS.trim().split('\n')) { const [a, b, k, t] = l.split('|'); (LINK[a] ||= []).push({ b, k, t }); }
// a man you buried once, met again (the legends do not mind). [him, you]
export const GHOST = [['You killed me. I felt all of it.', '> Then you know how it ends.'], ['You were the last thing that I saw.', '> I will be again.'], ['It was cold where you sent me.', '> Go back there.'], ['You put me in the ground. I got out.', '> I will dig deeper.']];
// the man they send when the one you killed cannot come
export const HEIR = ['You killed my friend. I carried him out. | > You can lie next to him. | I am going to do to you what you did to him.', 'The man you killed was my brother in everything but blood. | > He fought like one. | I am going to cut your heart out for him.', 'They gave me his sword. It still has your blood on it. | > It has more of his. | Not after today.', 'He had a wife. I had to tell her. | > Who will tell yours? | Nobody. I am walking out of here.', 'I watched him die. I know everything that you do. | > You did not watch closely enough. | Closely enough to kill you.'];
export const HEIRS = { s: ['I came here to kill you. And you give me my life.', 'Tell his wife that I tried.'], k: ['I am coming, brother. I am coming.', 'He said that it hurt. He was right.'], c: ['You are nearly done. He nearly had you. So did I.', 'One more cut. I needed one more cut.'], l: ['THAT WAS FOR HIM!', 'You can rest now, brother. He is dead.'] };
// he saw you last time with something else in your hands
export const CHANGED = ['You fought another way last time. It will not save you.', 'You have changed your weapons. You will bleed just the same.', 'New weapons. The same frightened man.', 'It does not matter what you carry. I know how you move.'];
