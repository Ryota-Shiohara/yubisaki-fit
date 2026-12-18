# 片手デモの画面資料

iPhone の縦画面を想定した試作。配信時期やアカウントで異なるレイアウトのうち、以下の例を基準とした。最上部は比較用のアプリ選択・配置切り替え。外部サービスへのログイン、投稿、注文、位置取得は行わない。

| 画面 | 参照 | 比較する操作 |
| --- | --- | --- |
| Instagram | [Metaのナビゲーション変更](https://about.fb.com/news/2025/09/in-india-instagram-debuts-a-reels-first-experience-for-its-mobile-app/) | 投稿下のいいね・コメント・保存 |
| YouTube | [再生位置の操作](https://support.google.com/youtube/answer/7509567?co=GENIE.Platform%3DiOS&hl=ja)・[視聴画面例](https://www.01net.com/actualites/youtube-teste-nouvelle-interface-mobile-elle-divise-deja.html) | 動画内の再生・送り、下の高評価など |
| LINE | [トーク](https://guide.line.me/ja/communication/chat-friends.html) | 入力欄の両側のボタン |
| Spotify | [再生中画面例](https://www.macsome.com/spotify-music-tips/clear-queue-in-spotify.html) | 再生・前後の曲・リピート |
| Google マップ | [経路](https://support.google.com/maps/answer/10271256?co=GENIE.Platform%3DiOS&hl=ja) | 地図上の操作と地点カードの経路・保存 |
| Amazon | [Amazon Japanの買い物ガイド](https://www.aboutamazon.jp/news/guide/how-to-shop-in-amazon) | 色選択・カートに入れる・カート |

## 画像の出典

内蔵の画像生成ツールで作成。保存先は `src/web/public/demo/photos.webp`。画面例のスクリーンショットは使用していない。

### 生成プロンプト

Produce a square contact sheet of EXACTLY FOUR independent realistic professional photographs in a precise 2 by 2 square grid with NO margins, zero gutters, no separators or frames, no captions or text anywhere. Each photo takes exactly one quarter of canvas. Top left: breathtaking Japanese summer street photograph in Kamakura from a slightly uphill sloping street with a green-and-cream Enoden train crossing the road in the foreground, overhead power lines and a vivid sparkling blue ocean with blue sky and big white clouds in the background. Top right: Lifestyle travel Instagram picture of a pastel Kyoto riverside at peach sunset with traditional architecture, glowing lanterns and reflections, film grain. Bottom left: album cover editorial fine art PHOTO side profile silhouette of a stylish adult Japanese woman with dark windswept hair facing left, saturated orange-red sunset sky over the ocean, huge pale sun, dreamy analog film grain, no typography. Bottom right: pristine Amazon ecommerce studio product packshot of a single pair of matte dark navy blue premium over ear wireless headphones on pure white, large centered complete object at three-quarter angle with soft shadow, metallic details and padded earcups, brandless, no text. Exactly 4 square photos edge to edge.
