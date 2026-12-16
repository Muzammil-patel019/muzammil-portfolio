#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
: "${JSON_JAR:?Set JSON_JAR to org.json json-20240303.jar}"
D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT
J=app/src/main/java/com/nightshift/hostel404
javac -encoding UTF-8 -cp "$JSON_JAR" -d "$D" "$J/Lan.java" "$J/Match.java" "$J/Warden.java" "$J/PageCall.java" "$J/PowerChain.java" "$J/Ledger.java" tests/*.java
java -cp "$JSON_JAR:$D" com.nightshift.hostel404.MatchTest
java -cp "$JSON_JAR:$D" com.nightshift.hostel404.PowerChainTest
java -cp "$JSON_JAR:$D" com.nightshift.hostel404.LedgerTest
java -cp "$JSON_JAR:$D" com.nightshift.hostel404.CircuitMatchTest
java -cp "$JSON_JAR:$D" com.nightshift.hostel404.CaptureTest
java -cp "$JSON_JAR:$D" com.nightshift.hostel404.ListenTest
java -cp "$JSON_JAR:$D" com.nightshift.hostel404.PageCallTest
java -cp "$JSON_JAR:$D" com.nightshift.hostel404.CrewTest
if [ "${1:-}" = preview ]; then
    java -cp "$JSON_JAR:$D" com.nightshift.hostel404.Desktop app/src/main/assets
fi
