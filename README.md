# SeatView — 3D Stadion Bilet Satışı və "Oturacaqdan Baxış"

Dairəvi/oval iki-yaruslu 3D stadionlarda bilet seçimi və oturacaqdan real baxış bucağı (POV) tətbiqi.
Üç fərqli idman növü üçün ayrıca arenalar mövcuddur: **Futbol**, **Basketbol** və **Voleybol**.

## Xüsusiyyətlər
- **360° Dairəvi Memarlıq (`CircularBowl.tsx`)**: İki yaruslu vahid pilləli beton kasa, orta yarus VIP şüşə lojalar, 360° LED media lentası, qövsvari konsol dam, radial polad fermalar, pilləkən addım işıqları.
- **3 İdman Arenası**:
  - **Futbol**: Zolaqlı çəmən örtüyü, FIFA xətləri, real kvadrat torlu 3D qapılar, texniki skamyalar, ulduzlu gecə atmosferi.
  - **Basketbol**: Laklı ağcaqayın parket (FIBA xətləri), şüşə lövhəli 3D səbətlər və 24s tablo, mərkəzdən asılı 4-tərəfli HD Jumbotron.
  - **Voleybol**: İki-tonlu FIVB Taraflex örtük, gərgin kvadrat tor, qırmızı-ağ antenalar, baş hakim qülləsi, dairəvi asma media halqası.
- **Erqonomik Stadion Oturacaqları**: Tünd anodlaşdırılmış metal karkas/qolaltılar (qlobal `InstancedMesh`) + konturlu qövsşəkilli oturacaq gövdələri (sektor başına `InstancedMesh`).
- **3 Kamera Rejimi (GSAP)**: Ümumi Baxış (Orbit) → Sektor Baxışı → Oturacaqdan Baxış (göz səviyyəsində məhdud baş çevirmə və zoom).
- **Minimalist SeatView UI**: Başlanğıc ekranında artıq təlimat və rəng cədvəli olmadan tam təmiz baxış, sürüşən səbət paneli və QR kodlu elektron bilet modalı.

## İşə salmaq

### 1. Birbaşa `index.html` ilə (server olmadan)
Kök qovluqdakı `index.html` faylı bütün JS və CSS kodlarını daxilində saxlayır — sadəcə brauzerdə açın (və ya GitHub Pages aktiv edin).

### 2. İnkişaf rejimi (Development)
```bash
npm install
npm run dev      # dev.html üzərindən canlı rejim
npm run build    # yenilənmiş tək-fayl index.html yaradır
```
