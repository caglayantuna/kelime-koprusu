// stdin: her satırda bir küçük harfli kelime. stdout: macOS Türkçe yazım denetiminden geçenler.
import AppKit
let c = NSSpellChecker.shared
guard c.availableLanguages.contains(where: { $0.hasPrefix("tr") }) else { fputs("tr yok\n", stderr); exit(2) }
while let w = readLine() {
  let r = c.checkSpelling(of: w, startingAt: 0, language: "tr", wrap: false, inSpellDocumentWithTag: 0, wordCount: nil)
  if r.location == NSNotFound || r.length == 0 { print(w) }
}
