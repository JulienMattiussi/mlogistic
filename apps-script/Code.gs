/**
 * Called by mLogistic (Apps Script API, scripts.run) right after it creates a
 * month tab: the Sheets API cannot see the images placed over the cells,
 * Apps Script can. Returns how many images were removed.
 */
function removeOverGridImages(spreadsheetId, sheetName) {
  var sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(sheetName)
  if (!sheet) throw new Error('Onglet introuvable : ' + sheetName)
  var images = sheet.getImages()
  images.forEach(function (image) {
    image.remove()
  })
  return images.length
}
