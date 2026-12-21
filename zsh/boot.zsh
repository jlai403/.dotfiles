_dots_cached_init() {
  local name="$1" extra="$2"
  shift 2
  local tool="$1"
  local cache_dir="${XDG_CACHE_HOME:-$HOME/.cache}/zsh/init"
  local cache_file="$cache_dir/$name.zsh"
  local stamp_file="$cache_dir/$name.stamp"
  local bin="${commands[$tool]:-}"
  [[ -n "$bin" ]] || return 0

  if ! zmodload -F zsh/stat b:zstat 2>/dev/null; then
    eval "$("$@" 2>/dev/null)"
    return 0
  fi

  local -A st
  zstat -H st -- "$bin" 2>/dev/null || {
    eval "$("$@" 2>/dev/null)"
    return 0
  }

  local stamp="$bin:${st[mtime]}:${st[size]}"
  if [[ -n "$extra" && -e "$extra" ]]; then
    local -A ex
    zstat -H ex -- "$extra" 2>/dev/null
    stamp+="|$extra:${ex[mtime]}:${ex[size]}"
  fi

  local cached_stamp=""
  if [[ -r "$stamp_file" ]]; then
    IFS= read -r cached_stamp < "$stamp_file"
  fi

  if [[ "$cached_stamp" == "$stamp" && -r "$cache_file" ]]; then
    source "$cache_file"
    return 0
  fi

  if [[ -r "$cache_file" ]]; then
    source "$cache_file"
    (_dots_write_init_cache "$cache_file" "$stamp_file" "$stamp" "$@") &!
    return 0
  fi

  mkdir -p "$cache_dir"
  _dots_write_init_cache "$cache_file" "$stamp_file" "$stamp" "$@" || return 1
  source "$cache_file"
}

_dots_write_init_cache() {
  local cache_file="$1" stamp_file="$2" stamp="$3"
  shift 3
  local cache_tmp="${cache_file}.$$" stamp_tmp="${stamp_file}.$$"
  "$@" > "$cache_tmp" 2>/dev/null || {
    rm -f "$cache_tmp"
    return 1
  }
  mv -f "$cache_tmp" "$cache_file"
  print -r -- "$stamp" > "$stamp_tmp" && mv -f "$stamp_tmp" "$stamp_file"
}

_dots_ensure_completions() {
  (( $+functions[compdef] )) && return 0
  autoload -Uz compinit
  compinit -C
  [[ -s "$HOME/.bun/_bun" ]] && source "$HOME/.bun/_bun"
  (( $+functions[compdef] )) && compdef _awsv awsv
}
