S () 
{ 
    timeout 280 node shot.mjs "$@" 2>&1 | grep -v "agent-proxy\|gstatic\|If a host\|Allowed\|Use the"
}
P () 
{ 
    sed "s/SEED/$2/;s/DEP/$3/g;s/ROOM;/$4;/;s/NB/$5/" jeu2.txt > /tmp/p.txt;
    S $1 "q=${6:-medium}" ${7:-1280} ${8:-720} "$(cat /tmp/p.txt)" 150
}
B () 
{ 
    sed "s/SEED/$2/;s/DEP/$3/;s/ARME/$4/;s/RR/$5/;s/NB/$6/g;s/CASTAT/$7/;s/CASTS/$8/" boss.txt > /tmp/b.txt;
    S $1 q=high ${9:-1280} ${10:-720} "$(cat /tmp/b.txt)" 150
}
