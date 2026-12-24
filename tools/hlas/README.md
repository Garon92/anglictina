# Nahrávky

Angličtinu v appce čte počítačový hlas [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) s britskou
výslovností. Nahrávky vznikají tady na počítači a do appky jdou hotové, takže znějí všem stejně a model se nikam nenahrává.

## Když se změní texty

```bash
cd tools/hlas
PY=~/.cache/anglictina-hlas/venv/bin/python
$PY nahraj.py pripravit     # projde texty appky a řekne, kolik nahrávek chybí
$PY nahraj.py nahrat        # nahraje jen to, co chybí nebo zní jinak; dá se přerušit
$PY nahraj.py sestavit      # hotové MP3 do public/audio a jejich seznam do src/voice/recorded.txt
```

Pak `npm test` a všechno commitnout. Test hlídá, že nahrávku mají všechny testy a poslechy. Jinde smí pár vět chybět,
do té doby je čte hlas z prohlížeče.

Na zvuk jedné vteřiny jsou potřeba asi dvě vteřiny procesoru. Pár vět je hned, celá appka (přes osm hodin řeči) by
se na jednom počítači nahrávala půl dne.

## Výslovnost

Text se nejdřív přepíše na výslovnost, tu čte model. `vyslovnost.json` opravuje, co slovník neví nebo čte jinak:

- **slova:** jména, česká slova a pár výjimek. Platí všude.
- **samostatne:** slova, která sama o sobě znějí jinak než ve větě (*a*, *the*, *read*).
- **ve vetach:** kde výslovnost závisí na smyslu (*used to*, *I read every evening*).

Zápis je z knihovny [misaki](https://github.com/hexgrad/misaki). Většina znaků je běžná fonetická abeceda, dvojhlásky
mají zkratky: `A` je *day*, `I` *my*, `Q` *go*, `W` *now*, `Y` *boy*, k tomu `ʤ` *job* a `ʧ` *chair*.

Čísla, data a zkratky rozepisuje `spelled()` v `hlas.py`. Tam je i obsazení hlasů a rychlost podle úrovně.

Samotnému slovu model přidá na začátek krátké „ə“, takže *cat* zní jako *a cat*. Krátké texty proto čte uprostřed delší
řeči a z nahrávky se vyříznou v pomlkách kolem nich (`in_speech()` a `cut()` v `hlas.py`). Krátké větě, které přepis
nedá žádný hlavní přízvuk (*And you?*, *How are you?*), ho doplní `stressed()`.

## Na novém počítači

```bash
brew install lame
python3.12 -m venv ~/.cache/anglictina-hlas/venv
~/.cache/anglictina-hlas/venv/bin/pip install "misaki[en]==0.9.4" onnxruntime numpy
~/.cache/anglictina-hlas/venv/bin/python -m spacy download en_core_web_sm
```

Do `~/.cache/anglictina-hlas/kokoro/` patří z [onnx-community/Kokoro-82M-v1.0-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX)
soubory `onnx/model.onnx` (uložit jako `model.onnx`), `tokenizer.json` a složka `voices/`. Celá složka
`~/.cache/anglictina-hlas` se dá smazat: co je hotové, ví `hotovo.txt`, a příště se nahraje jen to, co přibude.
