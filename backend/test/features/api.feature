Feature: Markdown Explorer HTTP API
  As a browser client of the markdown explorer
  I want a filesystem API rooted at the server root
  So that the UI can list, read, save and preview files, and keep its state safely

  Background:
    Given a workspace root is prepared
    And the server is running

  Scenario: List the root directory with relative paths and absolute root
    When I send a GET request to "/api/tree?path="
    Then the response status is 200
    And the JSON response field "path" is ""
    And the JSON response field "root" is the workspace root
    And the JSON response array "children" contains "README.md"
    And the JSON response array "children" contains "sub"
    And the JSON response child "sub" has type "dir" and lazy true
    And the JSON response child "README.md" has type "file" and lazy false

  Scenario: List a subdirectory
    When I send a GET request to "/api/tree?path=sub"
    Then the response status is 200
    And the JSON response field "path" is "sub"
    And the JSON response field "root" is the workspace root
    And the JSON response array "children" has length 1
    And the JSON response child "notes.md" has type "file" and lazy false
    And the JSON response child "notes.md" has path "sub/notes.md"

  Scenario: Reject path traversal in tree listing
    When I send a GET request to "/api/tree?path=../.."
    Then the response status is 403
    And the JSON response field "error" is "Forbidden path"

  Scenario: Report a non-directory and a missing directory
    When I send a GET request to "/api/tree?path=README.md"
    Then the response status is 400
    When I send a GET request to "/api/tree?path=missing"
    Then the response status is 404

  Scenario: Read a text file
    When I send a GET request to "/api/file?path=README.md"
    Then the response status is 200
    And the JSON response field "path" is "README.md"
    And the JSON response field "content" starts with "# Hello World"
    And the JSON response field "content" has length 14

  Scenario: Report a missing file and reject path traversal
    When I send a GET request to "/api/file?path=missing.md"
    Then the response status is 404
    When I send a GET request to "/api/file?path=../package.json"
    Then the response status is 403
    And the JSON response field "error" is "Forbidden path"

  Scenario: Detect binary content by sniffing
    When I send a GET request to "/api/file?path=blob.unknown"
    Then the response status is 415
    And the JSON response field "error" is "Binary file not editable"
    And the JSON response field "binary" is true

  Scenario: Reject an oversized plain read
    When I send a GET request to "/api/file?path=big.txt"
    Then the response status is 413
    And the JSON response field "error" is "File too large"
    And the JSON response field "max" is 2097152
    And the JSON response field "size" is greater than field "max"

  Scenario: Read a large text file in ranged chunks
    When I send a GET request to "/api/file?path=big.txt&offset=0&limit=1000"
    Then the response status is 200
    And the JSON response field "offset" is 0
    And the JSON response field "nextOffset" is 1000
    And the JSON response field "eof" is false
    And the JSON response field "content" has length 1000
    When I send a GET request to "/api/file?path=big.txt&offset=1000&limit=1000"
    Then the response status is 200
    And the JSON response field "offset" is 1000
    And the JSON response field "content" has length 1000
    And the JSON response field "eof" is false
    When I send a GET request to "/api/file?path=big.txt&offset=2250000&limit=1000"
    Then the response status is 200
    And the JSON response field "eof" is true
    And the JSON response field "content" is ""

  Scenario: Save a text file and read it back
    When I send a PUT request to "/api/file?path=README.md" with text body "# Updated content"
    Then the response status is 200
    And the JSON response field "ok" is true
    And the JSON response field "path" is "README.md"
    And the JSON response field "bytes" is 17
    When I send a GET request to "/api/file?path=README.md"
    Then the response status is 200
    And the JSON response field "content" is "# Updated content"

  Scenario: Reject unsupported methods on file endpoint
    When I send a DELETE request to "/api/file?path=README.md"
    Then the response status is 405
    And the JSON response field "error" is "Method not allowed"

  Scenario: Serve image bytes with an image content type
    When I send a GET request to "/api/raw?path=pixel.png"
    Then the response status is 200
    And the response content type is "image/png"
    And the response bytes at offset 1 equal "PNG"

  Scenario: Raw endpoint reports missing files and traversal
    When I send a GET request to "/api/raw?path=missing.png"
    Then the response status is 404
    When I send a GET request to "/api/raw?path=../package.json"
    Then the response status is 403

  Scenario: Read default UI state
    When I send a GET request to "/api/state"
    Then the response status is 200
    And the JSON response field "file" is null
    And the JSON response array "expanded" has length 0

  Scenario: Persist UI state
    When I send a PUT request to "/api/state" with JSON body:
      """
      { "file": "README.md", "expanded": ["sub"], "treeWidth": 300 }
      """
    Then the response status is 200
    And the JSON response field "ok" is true
    When I send a GET request to "/api/state"
    Then the response status is 200
    And the JSON response field "file" is "README.md"
    And the JSON response array "expanded" contains "sub"
    And the JSON response field "treeWidth" is 300

  Scenario: Serve the frontend single page app and its assets
    When I send a GET request to "/"
    Then the response status is 200
    And the response content type is "text/html; charset=utf-8"
    And the response text contains "Markdown Explorer"
    When I send a GET request to "/css/main.css"
    Then the response status is 200
    And the response content type is "text/css; charset=utf-8"
    When I send a GET request to "/js/main.js"
    Then the response status is 200
    And the response content type is "text/javascript; charset=utf-8"

  Scenario: Reject static path traversal and report unknown routes
    When I send a GET request to "/..%2F..%2Fpackage.json"
    Then the response status is 403
    When I send a GET request to "/api/nope"
    Then the response status is 404
