# python3 docs/regles.py : refait REGLES.pdf (à mettre à jour à chaque changement de règle)
import os
from reportlab.platypus import *
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib import colors
S=getSampleStyleSheet(); F=[]
def h(t): F.append(Paragraph(t,S['Heading2']))
def p(t): F.append(Paragraph(t,S['BodyText']))
def tab(l,w):
    t=Table([[Paragraph(c,S['BodyText']) for c in r] for r in l],colWidths=w)
    t.setStyle(TableStyle([('GRID',(0,0),(-1,-1),.5,colors.grey),('BACKGROUND',(0,0),(-1,0),colors.HexColor('#e8e4da')),('VALIGN',(0,0),(-1,-1),'TOP')])); F.append(t)
F.append(Paragraph('Arête : règles du jeu (version du 30/12/2026)',S['Title']))
p('<b>But :</b> partir de la salle 0-0-0 et atteindre la salle 4-4-4 (complexe de 5×5×5). On gagne en franchissant une trappe vers 4-4-4.')
h('1. Glyphes : X, Y, Z (de gauche à droite)')
p('Nombre de traits : 1 = barre, 2 = angle, 3 = triangle, 4 = carré, 5 = pentagone. État : <b>fermé</b>, <b>brisé</b> (un trait coupé) ou <b>pointé</b> (point au centre).')
p('<b>Trappe murale : seuls X et Y comptent. Trappe au plafond ou au sol : seul Z compte.</b> On compare chaque glyphe de la salle quittée au glyphe de même place de la salle visée. Les glyphes ignorés sont grisés.')
h('2. Lois (la loi en cours est écrite en haut de l’écran)')
tab([['Loi (dans l’ordre)','Le passage TUE si…'],['1. Différentielle','l’écart de traits dépasse 1, OU on passe d’un brisé à un pointé'],['2. Addition','la somme des traits visés est impaire (X+Y au mur, Z en haut ou en bas)'],['3. Opposition','un glyphe comparé a le même nombre de traits qu’à la même place ici'],['4. Symétrie','brisé ne s’inverse pas : brisé vers brisé, ou non brisé vers non brisé (pointé = non brisé)']],[120,340])
p('La loi change tous les <b>4 passages ou attentes</b>, puis le cycle recommence. À chaque changement, une rangée de salles glisse d’une case (4 rangées, à tour de rôle) ; vous glissez avec votre salle.')
h('3. Pièges')
tab([['Glyphes comparés de la salle visée','Piège'],['au moins un brisé','Pics (seul piège déclenché par la botte)'],['sinon, au moins un pointé','Flammes, acide ou lames'],['sinon','Gaz : le champ de vision s’élargit, puis le nuage apparaît']],[230,230])
h('4. Actions')
tab([['Touche','Effet'],['ZQSD, souris','marcher, regarder'],['E','ouvrir, puis franchir'],['F','lancer une botte (5 par partie, trappe ouverte)'],['R','attendre : avance le cycle (3 fois par partie)'],['C','carnet : carte, passages, lois apprises, notes'],['P ou Échap / I','menu pause (volume, sensibilité, luminosité, champ de vision, secousses) / performances']],[100,360])
h('5. Fantôme')
p('Après une mort, le même complexe recommence. Dans chaque salle, votre écho grimpe vers la trappe prise la fois précédente, qui reste ouverte environ 1,5 s puis se referme en 1,7 s. Il disparaît dès que vous quittez son chemin. Votre corps gît au seuil de la salle mortelle, visible par la trappe ouverte. « Nouveau complexe » efface l’écho ; une victoire aussi.')
p('<b>Morts :</b> chaque piège a sa mise en scène (sang, flammes, pluie d’acide, vertige), puis vous vous effondrez.')
h('6. Salles étranges (environ 1 sur 6, jamais la première)')
tab([['Salle','Effet'],['Apesanteur','vue flottante, poussières en tourbillon, marche ralentie'],['Inversée','vue retournée, poussières montantes'],['Lourde','marche lente, vue basse, poussières qui tombent'],['Miroir','gauche/droite inversées ; X et Y permutés à l’écran, la loi garde le vrai ordre']],[100,360])
h('7. Indices et couleurs')
p('La première salle donne un indice sur la loi Différentielle ; des cadavres donnent d’autres passages mortels, avec la pastille de leur loi. La couleur d’une salle est seulement décorative. Réglages : src/reglages.js.')
SimpleDocTemplate(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','REGLES.pdf'),title='Arête : règles').build(F)
