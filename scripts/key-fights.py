"""Key magenta fight poses into transparent cast sprites."""
from pathlib import Path
from PIL import Image
import numpy as np

ROOT = Path("/workspace/artifacts/imagine_images")
OUT = Path("/workspace/public/cast")

FILES = {
    "hana-knit-punch": "a879a4d8-a210-47f1-b8a6-6b4e657a5dcd",
    "ren-shirt-punch": "5c6f6934-eced-41c1-8a35-df4b40a66579",
    "mio-cardigan-punch": "b9fa8572-6f75-4f9b-9169-70bedefef590",
    "kai-field-punch": "4cee36aa-269d-428c-8f9e-954b74ee27e6",
    "lila-blouse-punch": "04e72309-9db9-42ed-a775-76f0e15c8a9b",
    "theo-vest-punch": "4999e691-31f5-4063-b70f-f5a784021fc8",
    "nia-bomber-punch": "4fdd67c2-0c03-48cc-a728-7903fee90955",
    "sol-polo-punch": "8ca489a5-f0c9-4ba8-a861-96d224211360",
    "jun-sweater-punch": "5eca7cc5-68b4-41e7-a638-ad8e8c61919a",
    "sera-overalls-punch": "1bb319f8-56f4-4be8-b635-dd0b230ef90d",
    "noor-coat-punch": "b1676b61-badb-40e6-86fe-e9df242e33e0",
    "ivo-jacket-punch": "fc0eeedb-b6a7-47a2-8014-efe410ab6296",
    "hana-knit-kick": "b599ced7-c0fe-4fc8-bc6f-36639da8f44c",
    "ren-shirt-kick": "c50cdf6d-9add-44cd-8967-763eae6b3a92",
    "mio-cardigan-kick": "6013829d-57ee-4e6e-91a6-2cbd5e2882fc",
    "kai-field-kick": "695449c0-2fe7-4650-8f9f-f920eff6de7f",
    "lila-blouse-kick": "646c54b8-d3a7-4979-a41c-59dd1e1a37fe",
    "theo-vest-kick": "4077b4d0-c528-4a77-9150-a3a7b4004c2c",
    "nia-bomber-kick": "f4441f8f-cadd-4521-88c0-d77bd04865d2",
    "sol-polo-kick": "8d5edc64-50e9-4237-ae3a-0b4371107e51",
    "jun-sweater-kick": "8dafa7d5-83f7-4e27-a292-80cc70543a73",
    "sera-overalls-kick": "eb1d3a4a-5143-4929-97c9-2f58c2b9af47",
    "noor-coat-kick": "cd2394db-a8e0-4589-adcf-62264d4599ad",
    "ivo-jacket-kick": "fcc8960c-ad94-4943-bf0c-70ceb3eca592",
    "hana-knit-guard": "2c64cc60-d47a-4233-86c7-5c4e0971c2a7",
    "ren-shirt-guard": "6b80f8f0-986c-4d0c-990b-fd50fb7ec384",
    "mio-cardigan-guard": "94ac6f11-ed9a-43ad-a0be-613198e0acc1",
    "kai-field-guard": "2dce3172-09d7-4b4c-9e6d-b1b3cb63c1cc",
    "lila-blouse-guard": "a1c703b7-3dab-41f1-842f-2c46d5e38d30",
    "theo-vest-guard": "9ced2edc-d4e7-4a1f-ae35-ebd3b64a075d",
    "nia-bomber-guard": "f7106438-30ef-4a86-9091-82e5aa2b8d68",
    "sol-polo-guard": "d29a8a96-40b5-4687-bea6-4a8a47678072",
    "jun-sweater-guard": "e380dd48-b723-49c2-90f7-fda0be812e99",
    "sera-overalls-guard": "6d7a2590-e4e6-4655-8c96-12303eb639ee",
    "noor-coat-guard": "5f8ac245-2770-4958-8f45-54453145db6b",
    "ivo-jacket-guard": "0a6902cb-f710-4078-8121-85c4db0a62d4",
    "hana-knit-dodge": "fa84d62b-c24b-4740-b44d-e7d44475ce98",
    "ren-shirt-dodge": "4dce4f04-a22e-4490-ad59-e49f1a1f7b46",
    "mio-cardigan-dodge": "f9e31221-e422-4d32-827f-d254835337e1",
    "kai-field-dodge": "1db97bd6-bcb3-4456-bfd0-71bfe794313e",
    "lila-blouse-dodge": "148f4582-90a3-4c2e-b358-ab76523f63d0",
    "theo-vest-dodge": "d855268f-4f9b-462f-b3fa-0836444b4373",
    "nia-bomber-dodge": "ce32132f-ccbb-4612-9078-0cfe5070e9bc",
    "sol-polo-dodge": "c09b6ab5-d45b-4170-b34f-2841bf7d84b6",
    "jun-sweater-dodge": "451f2877-d6e1-42e9-8b29-c0ed2f496bae",
    "sera-overalls-dodge": "a197363b-7e81-48f0-93f6-2c3386fde2a4",
    "noor-coat-dodge": "edc32a3b-e500-416a-a151-2774915a9402",
    "ivo-jacket-dodge": "30689792-40b4-4fd0-8c3f-66d8096d2de8",
    "hana-knit-swing": "39b49028-b135-4ef5-8679-2adcaa78bfe0",
    "ren-shirt-swing": "69f24342-f966-4d31-8205-d3d319356573",
    "mio-cardigan-swing": "bed46502-957b-4489-9be2-44adb4639a82",
    "kai-field-swing": "7f7ec4a6-4ecd-4db9-abbf-6cf5a085a735",
    "lila-blouse-swing": "94a564f3-4e3b-4dc7-ac83-0dc2ed87b9c2",
    "theo-vest-swing": "da0dbb5e-4a2e-4cee-9725-03846983d54c",
    "nia-bomber-swing": "81eb0d47-a7a7-420a-b6b5-e0363b64bb99",
    "sol-polo-swing": "1444ac99-ae77-404c-868e-dacf1a748b7b",
    "jun-sweater-swing": "72708663-ae3d-41c5-b078-ba265a683b9e",
    "sera-overalls-swing": "ac22c7c4-5b42-4343-b4ad-27c55e5a0ac8",
    "noor-coat-swing": "ebe98ba4-e95e-4f4f-8499-5a47e6c4e424",
    "ivo-jacket-swing": "f0d7d464-1e29-4532-86bd-3b7fc11aa2a8",
    "hana-knit-reel": "e5bae622-982a-45b3-9d8f-b0e5de7b43fd",
    "ren-shirt-reel": "1705b547-6e44-45b4-8f57-08d1ebba7ef5",
    "mio-cardigan-reel": "871dccb2-2b2e-4284-8765-d092b10a4788",
    "kai-field-reel": "592eaeb7-3ac8-49a3-8300-350067d7ddff",
    "lila-blouse-reel": "4440c1d3-0020-4da7-a31a-ff93efa3a1b3",
    "theo-vest-reel": "d478d6d7-4ff4-4a7d-8b7a-dd755749536e",
    "nia-bomber-reel": "1f2e150e-c4ae-407d-a3fd-a27ecb293b60",
    "sol-polo-reel": "825ca6f1-0ee4-471c-b14d-13ae80d2f7b3",
    "jun-sweater-reel": "74eaf8e7-b5da-41db-b32e-52955909f6b9",
    "sera-overalls-reel": "344f96a3-e5b8-4646-8feb-6b00d70a7f93",
    "noor-coat-reel": "abdd793d-5864-4a7c-9535-cbf5f8fff68b",
    "ivo-jacket-reel": "b8c776a2-1037-442b-b1a2-0329d659d5d5",
}


def key(path: Path) -> Image.Image:
    im = Image.open(path).convert("RGBA")
    arr = np.array(im)
    rgb = arr[:, :, :3].astype(np.int16)
    edge = np.concatenate([
        rgb[0, :, :], rgb[-1, :, :], rgb[:, 0, :], rgb[:, -1, :],
    ], axis=0)
    ghost = np.median(edge, axis=0)
    dist = np.sqrt(((rgb - ghost) ** 2).sum(axis=2))
    # Magenta plate: red and blue high, green low.
    mag = (rgb[:, :, 0] > 160) & (rgb[:, :, 2] > 140) & (rgb[:, :, 1] < 140) & (rgb[:, :, 0] > rgb[:, :, 1] + 40)
    alpha = arr[:, :, 3]
    alpha[(dist < 48) | mag] = 0
    fringe = (dist < 78) & (alpha > 0)
    alpha[fringe] = np.minimum(alpha[fringe], ((dist[fringe] - 48) * 8).astype(np.uint8))
    arr[:, :, 3] = alpha
    ys, xs = np.where(arr[:, :, 3] > 16)
    if len(xs) == 0:
        raise SystemExit(f"empty {path}")
    pad = 12
    x0, x1 = max(0, xs.min() - pad), min(arr.shape[1], xs.max() + pad + 1)
    y0, y1 = max(0, ys.min() - pad), min(arr.shape[0], ys.max() + pad + 1)
    return Image.fromarray(arr[y0:y1, x0:x1])


def main() -> None:
    for name, asset in FILES.items():
        src = ROOT / f"{asset}.jpg"
        if not src.exists():
            raise SystemExit(f"missing {src}")
        img = key(src)
        dest = OUT / f"{name}.png"
        img.save(dest)
        print(name, img.size)
    print("wrote", len(FILES))


if __name__ == "__main__":
    main()
