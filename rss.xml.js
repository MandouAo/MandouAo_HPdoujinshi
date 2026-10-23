import rss from "@astrojs/rss";

export async function GET(context) {
  // キー（ファイルパス）も取得するためにオブジェクトそのままではなく、 glob の戻り値をそのまま使う
  const postImportResult = import.meta.glob("./**/*.{md,astro}", {
    eager: true,
  });

  // RSSに含めるアイテムを絞り込んで整形
  const rssItems = Object.entries(postImportResult)
    .map(([filePath, post]) => {
      // ファイルパス（例: "./posts/my-article.astro" や "./diary/hello.md"）からURLのパーツを計算する
      // 先頭の「./」を取り除き、末尾の「.astro」や「.md」を取り除く
      const cleanPath = filePath
        .replace(/^\.\//, "") // 先頭の "./" を削除
        .replace(/\.(astro|md)$/, "") // 末尾の ".astro" または ".md" を削除
        .replace(/\/index$/, ""); // もし "index.astro" などの場合は "index" を削ってディレクトリ名だけにする

      // Markdownファイルの場合
      if (post.frontmatter) {
        return {
          title: post.frontmatter.title,
          dateStr: post.frontmatter.date, // "2025-11-27" の形式
          description: post.frontmatter.description,
          urlPath: cleanPath,
        };
      }

      // Astroファイルの場合（metadataがエクスポートされている場合のみ対象にする）
      if (post.metadata) {
        return {
          title: post.metadata.title,
          dateStr: post.metadata.date, // "2025-11-27" の形式
          description: post.metadata.description,
          urlPath: cleanPath,
        };
      }

      // metadataがない通常のAstroファイル（トップページやコンタクト等）は除外対象にする
      return null;
    })
    // 有効なデータ（null以外）かつ、日付データ（dateStr）が存在するものだけに絞り込む
    .filter((item) => item !== null && item.dateStr)
    // 日付の新しい順（降順）に並び替える
    .sort(
      (a, b) => new Date(b.dateStr).getTime() - new Date(a.dateStr).getTime(),
    )
    // 最終的に@astrojs/rssが受け付ける形式にマッピング
    .map((item) => {
      // urlPath（例: "posts/my-article"）の前後をきれいに整形してスラッシュで囲う
      const link = `/${item.urlPath}/`.replace(/\/+/g, "/"); // 重複したスラッシュ（"//"）を1つにまとめる

      return {
        title: item.title,
        pubDate: new Date(item.dateStr), // "2025-11-27" を正しくDateオブジェクトに変換
        description: item.description,
        link: link,
      };
    });

  return rss({
    title: "----",
    description: "----",
    site: context.site,
    items: rssItems,
    customData: `<language>ja-jp</language>`,
  });
}
