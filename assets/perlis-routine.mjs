// Activity weights per decision, not a fixed timetable. Minutes are local to Kangar.
const morning = ['stretch','stretch','rest','groom','watch','laptop'];
const business = ['laptop','laptop','attention','groom','watch','rest'];
const lunch = ['nap','nap','rest','rest','groom','watch'];
const afternoon = ['rest','watch','groom','attention','laptop','stretch'];
const dusk = ['watch','watch','rest','groom','attention'];
const evening = ['moon','moon','laptop','laptop','attention','rest'];
const midnight = ['yawn','yawn','laptop','attention','moon','nap'];
const sleepy = ['nap','nap','nap','yawn','moon','rest'];

export function routine(minute,night,last,random=Math.random) {
    const hour = Math.floor(minute/60);
    const quiet = hour<2 || hour>=23 ? midnight : hour<6 ? sleepy :
        hour<9 ? morning : hour<12 ? business : hour<15 ? lunch :
        hour<18 ? afternoon : hour<20 ? dusk : evening;
    const active = ['walk','follow','photo','call','rub','chase','zoom'];
    if (quiet===dusk || quiet===business) active.push('photo','photo');
    if (quiet===morning || quiet===afternoon) active.push('walk','follow');
    const rare = night ? ['meteor','coffee','doze','bomb','cuddle'] :
        ['butterfly','frog','bomb','cuddle'];
    const roll=random();
    const group=roll<.70 ? [...quiet,'hair'] : roll<.95 ? active : rare;
    const options=group.filter(k=>k!==last);
    return options[Math.floor(random()*options.length)];
}
