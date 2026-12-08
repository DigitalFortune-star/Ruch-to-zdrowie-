# Zacznij trening

Ruch to zdrowie to prosta polskojęzyczna aplikacja do codziennego ruchu w domu. Z profilu i oceny ostatniego treningu dobiera ćwiczenia, powtórzenia i przerwy. Zestaw bazowy można wykonać bez sprzętu. Hantle, guma i ławeczka są opcjonalne.

## Uruchomienie

Aplikacja działa jako strona statyczna. W katalogu repozytorium uruchom:

```sh
python3 -m http.server 3000
```

Otwórz http://localhost:3000. Profil, ustawienia dźwięku i historia pozostają w pamięci tej przeglądarki. Polski głos zależy od syntezatora mowy dostępnego na urządzeniu.

## Android

[Pobierz instalator APK](https://raw.githubusercontent.com/DigitalFortune-star/Ruch-to-zdrowie-/main/downloads/zacznij-trening.apk). Aplikacja zawiera pliki treningu i działa offline na Androidzie 8.0 lub nowszym. Komunikaty głosowe korzystają z polskiego głosu zainstalowanego w systemie.

Do zbudowania APK potrzebujesz JDK, Android SDK Platform 35, Android SDK Build-Tools 35.0.0 i klucza podpisującego o aliasie `trening`. Ustaw `ANDROID_HOME`, `ANDROID_SIGNING_KEYSTORE` oraz `ANDROID_SIGNING_PASSWORD`, a następnie uruchom `./android/build.sh`. Wynik pojawi się w katalogu `android/out`.
