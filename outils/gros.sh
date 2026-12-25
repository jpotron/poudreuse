# sh outils/gros.sh <page> <qualité> <nom> <temps> <vue> [LxH] : une seule vue en grand  ->  captures/<nom>.jpg
COTE=1 sh "$(dirname "$0")/planche.sh" "$1" "$2" "$3" "$4" "$5" "${6:-1600x740}"
