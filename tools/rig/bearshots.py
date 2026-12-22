# The Bear rebuild's shot tables: the arcade attack each film replicates (video times, what the shot
# shows) and where our film's matching shot sits (from the film timing). Used by film.py (SBS=1) and
# sbs.py. Arcade sources: Brown Bear y36Y_Ue2Pr0 (G, P), Giant Panda pbzFslAMQBY (T), Asiatic Black
# Bear lDg1uRG3rrM (S). (name, start s, end s, what the arcade shot shows)
ARCADE={
 'G':[('title',84.53,87.67,'profile, low; bear 45% of frame; rays, name, white'),
      ('head-on',87.67,88.87,'head-on 3/4, low, close; on all fours 62%; aura flares'),
      ('bound at lens',88.87,89.07,'bounds at the lens, fills the frame, dust'),
      ('victim alone',89.07,89.57,'victim alone, low close, 85% of the width'),
      ('ram',89.57,90.27,'same shot: bear comes in from lens side, rams it across the ground'),
      ('uppercut',90.27,90.47,'bear upright centre, light streak, victim thrown up, number'),
      ('sky',90.47,91.13,'victim 8%, small in the sky, radial lines, number'),
      ('fire void',91.13,92.63,'fire void; bear upright from low 3/4, knees to head, arm cocked'),
      ('falling view',92.63,94.0,'straight down from high: bear a dot (6%) growing to 22%'),
      ('wait+punch',94.0,94.97,'low close: bear upright at frame edge looks up; victim drops in, punch, white burst'),
      ('rocks',94.97,97.7,'wide low: outcrop 30% wide; victim streaks in, rocks blow, smoke'),
      ('watch',97.7,99.77,'over the shoulder: head and back fill a third; smoke centre')],
 'P':[('title',186.9,190.0,'profile, low; rays, name, white'),
      ('head-on rise',190.0,191.83,'head-on low: rises off all fours to 85% of frame, cocks right arm'),
      ('same, arm cocked',191.93,192.3,'white frame, then the same shot, arm cocked high'),
      ('fire void',192.47,193.13,'white, grey fade; fire void, waist up fills frame, arm comes round, glint'),
      ('into the lens',193.13,193.37,'face fills the lens, then fur; black frame, red-white frame'),
      ('red arena to landing',193.47,196.37,'ONE fixed side-on wide: red arena, victim drops in from top, lands right of centre (14%), day returns, total')],
 'T':[('title',16.5,19.4,'profile, low; rays, name, white'),
      ('head-on coil',19.5,20.4,'head-on 3/4, low, close; on all fours 78%; coils lower'),
      ('spring',20.4,20.9,'same shot: springs out of the top, dust column'),
      ('up in the sky',20.9,21.6,'from the ground looking up: 35% shrinking to 8% in blue sky'),
      ('falls at lens',21.7,22.6,'from the ground: falls AT the lens, 10% to full frame, radial lines'),
      ('POV',22.7,23.3,'straight down from high: victim tiny (5%) in radial lines, looking up'),
      ('victim close',23.4,23.7,'victim close from above/front, lines, to white'),
      ('explosion',23.75,26.0,'wide: white-out, fireball 60% of frame, total'),
      ('stand',26.1,29.5,'attacker big (50%) in front of the smoke, faces the lens')],
 'S':[('title',128.4,131.3,'profile, low; rays, name, white'),
      ('close-up',131.48,133.0,'extreme close-up: head and shoulder fill frame, heaving'),
      ('boulder overhead',133.16,134.7,'from low looking up: boulder 60% of frame over the upright bear'),
      ('throw',134.84,135.7,'wide side: hurls the boulder, drops to all fours'),
      ('upright',135.96,137.4,'medium 3/4: stands upright 85%, watching it go'),
      ('boulder at lens',137.64,137.95,'from under it: boulder comes down until it fills the lens'),
      ('lands on victim',138.2,138.8,'wide: boulder (25%) lands on the victim, dust, small numbers'),
      ('victim in sky',139.04,139.7,'victim 8%, small against the sun, radial lines'),
      ('crack+blast',139.88,140.72,'close on the boulder: victim comes down on it, cracks, explosion, total'),
      ('explosion wide',141.0,142.4,'wide: fireball, rubble'),
      ('stand',142.68,145.5,'attacker centre (40%) in front of the blast')]}
def ours(move,T):
    A=T['actionLead'];E=T['titleEnd'];out=[('title',T['titleIn'],E)]
    beats=lambda:[(b['name'],b['ms']) for b in T['comboBeats']]
    if move=='G':
        out+=[('head-on',E,A+T['lungeAt']),('bound at lens',A+T['lungeAt'],A+T['pauseAt']),('victim alone',A+T['pauseAt'],A+T['contact']),('ram',A+T['contact'],T['comboAt'])]
        a=T['comboAt'];nm={'up':'uppercut','sky':'sky','gather':'fire void','fall':'falling view','smash':'wait+punch'}
        for n,ms in beats():out.append((nm.get(n,n),a,a+ms));a+=ms
        out+=[('rocks',T['launchAt'],T['watchAt']),('watch',T['watchAt'],T['returnAt'])]
    elif move=='P':
        out+=[('head-on rise',E,A+T['cutAt']),('same, arm cocked',A+T['cutAt']+60,A+T['fireStart']),('fire void',A+T['fireStart']+90,A+T['lungeAt']),
              ('into the lens',A+T['lungeAt'],T['launchAt']),('red arena to landing',T['launchAt'],T['returnAt'])]
    else:
        a=T['comboAt'];names=[r[0] for r in ARCADE[move][1:]]
        for (n,ms),lab in zip(beats(),names):out.append((lab,a,a+ms));a+=ms
        k=len(T['comboBeats']);out+=[(names[k],T['launchAt'],T['watchAt']),(names[k+1],T['watchAt'],T['returnAt'])]
    return out
def fracs(d):
    return [.5] if d<.45 else [.25,.75] if d<1.3 else [.12,.5,.88] if d<2.4 else [.08,.36,.64,.92]
def plan(move,T):
    """[(label, frac, arcade s, our ms, arcade description, arcade len s, our len s)]"""
    o={n:(a,b) for n,a,b in ours(move,T)};out=[]
    for n,a0,a1,desc in ARCADE[move]:
        if n not in o:continue
        for f in fracs(a1-a0):out.append((n,f,a0+(a1-a0)*f,o[n][0]+(o[n][1]-o[n][0])*f,desc,a1-a0,(o[n][1]-o[n][0])/1000))
    return out
