# Zacznij trening

Ruch to zdrowie to prosta polskojęzyczna aplikacja do codziennego ruchu w domu. Z profilu i oceny ostatniego treningu dobiera ćwiczenia, powtórzenia i przerwy. Zestaw bazowy można wykonać bez sprzętu. Hantle, guma i ławeczka są opcjonalne.

## Uruchomienie

Aplikacja działa jako strona statyczna. W katalogu repozytorium uruchom:

```sh
python3 -m http.server 3000
```

Otwórz http://localhost:3000. Profil, ustawienia dźwięku i historia pozostają w pamięci tej przeglądarki. Polski głos zależy od syntezatora mowy dostępnego na urządzeniu.
