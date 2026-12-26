WAKEUP_ALL_LOW = 0
arme = None
def wake_on_ext1(p, l):
    global arme; arme = [x.n for x in p] if p else None
