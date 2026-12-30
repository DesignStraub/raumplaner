"""Schnittplan des Import-Shorts in Sekunden. Kommt die Sprachaufnahme, werden nur diese Zeiten angepasst."""
FPS = 24
A, B, C, D, E1, E2, F, G = 4.0, 4.5, 4.25, 5.0, 3.5, 3.5, 4.5, 3.5
SHOTS = dict(A=A, BC=B + C, D=D, E1=E1, E2=E2, F=F, G=G)
# Ereignisse auf dem Handy (Zeit ab Beginn von B)
SCREEN = dict(choose=1.0, read=1.15, open=1.95, scan0=2.2, scan1=3.7, tapA=B + .9, tapB=B + 1.8, list=B + 2.95, build=B + 3.6)
