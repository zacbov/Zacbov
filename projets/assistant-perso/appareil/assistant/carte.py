# ============================================================
# carte.py : broches du kit Seeed TRMNL 7.5" (OG) + XIAO ESP32-S3 Plus
# Tout est soudé sur la carte : il n'y a RIEN à câbler ni à changer ici.
# (Les PIN_... de ton ancien config.py sont ignorées.)
# ============================================================

# --- Écran 7,5" 800x480 (contrôleur UC8179) ---
EPD_SCK = 7
EPD_MOSI = 9
EPD_MISO = 8      # non utilisée par l'écran, réservée pour le bus SPI
EPD_CS = 44
EPD_DC = 10
EPD_RST = 38
EPD_BUSY = 4      # au niveau bas = écran occupé

# --- Les 3 boutons de la carte (appuyé = niveau bas) ---
BOUTONS = (2, 3, 5)              # KEY1, KEY2, KEY3
ACTION, SUIV, PREC = 0, 1, 2     # rôle de chaque bouton, dans l'ordre ci-dessus

# --- Mesure de la batterie ---
BAT_ADC = 1
BAT_EN = 6        # à mettre à 1 pendant la mesure seulement
BAT_RAPPORT = 2.0 # pont diviseur de la carte

# --- Capteur SHT41 (I2C logiciel) ---
CAPTEUR_SDA = 43  # broche D6 du XIAO
CAPTEUR_SCL = 39  # broche D12 du XIAO Plus
