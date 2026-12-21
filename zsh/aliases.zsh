# Platform layer (macOS-only aliases live in zsh/os/darwin.zsh)
_dots_os="$HOME/.dotfiles/zsh/os/${(L)$(uname -s)}.zsh"
[[ -f "$_dots_os" ]] && source "$_dots_os"
unset _dots_os

alias cls=clear

# Default target for orphaned_symlinks when no path is given.
: ${ZSH_ORPHAN_PATHS:=$HOME/.local/bin}

function orphaned_symlinks() {
  local dry_run=false
  local paths=()

  # Parse args
  while [[ $# -gt 0 ]]; do
    case "$1" in
      -n|--dry-run)
        dry_run=true
        shift
        ;;
      -h|--help)
        echo "Usage: orphaned_symlinks [-n|--dry-run] [path ...]"
        echo ""
        echo "Examples:"
        echo "  orphaned_symlinks                     # scan default Homebrew paths"
        echo "  orphaned_symlinks -n /usr/local/bin   # dry run on path"
        echo "  orphaned_symlinks /some/path          # delete orphaned links"
        return 0
        ;;
      *)
        paths+=("$1")
        shift
        ;;
    esac
  done

  # Default path: set per-OS in zsh/os/<os>.zsh (Homebrew bin on macOS).
  if [[ ${#paths[@]} -eq 0 ]]; then
    paths=(${=ZSH_ORPHAN_PATHS})
  fi

  # Run
  if $dry_run; then
    echo "DRY RUN — showing broken symlinks in: ${paths[*]}"
    find "${paths[@]}" -type l ! -exec test -e {} \; -exec echo rm {} \;
  else
    echo "Removing broken symlinks in: ${paths[*]}"
    find "${paths[@]}" -type l ! -exec test -e {} \; -exec rm {} \;
  fi
}

# aws
function awsv() {
	aws-vault exec "$@" -- zsh -i
}

function _awsv() {
	local -a matches
	if [[ ${words[CURRENT-1]} == (-d|--duration) ]]; then
		matches=(1h 2h 4h 8h 12h)
	else
		matches=(${(f)"$(aws-vault --completion-bash exec "${(@)words[2,CURRENT]}" 2>/dev/null)"})
	fi
	compadd -a matches
}
if (( $+functions[compdef] )); then
	compdef _awsv awsv
fi

if (( $+commands[fzf] )) && [[ -o interactive ]]; then
	_awsv_select() {
		local -a profiles
		local cur choice
		cur=${LBUFFER##*[[:space:]]}
		profiles=(${(f)"$(aws-vault --completion-bash exec '' 2>/dev/null)"})
		(( ${#profiles} )) || return
		choice=$(print -rl -- "${profiles[@]}" | fzf --height=40% --reverse --border=rounded --query="$cur" --prompt='aws profile> ') || return
		LBUFFER="${LBUFFER[1,-${#cur}-1]}$choice"
		zle accept-line
	}
fi

if [[ -o interactive ]]; then
	_awsv_tab() {
		local -a toks
		local cur
		toks=(${(z)LBUFFER})
		cur=${LBUFFER##*[[:space:]]}
		if [[ $toks[1] == awsv && $LBUFFER == *[[:space:]]* ]]; then
			if [[ $toks[-1] == (-d|--duration) || ( -n $cur && $toks[-2] == (-d|--duration) ) ]]; then
				_dots_ensure_completions
				zle expand-or-complete
			elif (( $+functions[_awsv_select] )); then
				_awsv_select
			else
				_dots_ensure_completions
				zle expand-or-complete
			fi
		else
			_dots_ensure_completions
			zle expand-or-complete
		fi
	}
	zle -N _awsv_tab
	bindkey '^I' _awsv_tab
fi

function awsv_add_role() {
	local profile_name role_arn source_profile region
	local config_file="${HOME}/.aws/config"

	read "profile_name?Profile name: "
	if [[ -z "$profile_name" ]]; then
		echo "Error: profile name cannot be empty"
		return 1
	fi

	read "role_arn?Role ARN: "

	read "source_profile?Source (base) profile: "
	if [[ -z "$source_profile" ]]; then
		echo "Error: source profile cannot be empty"
		return 1
	fi

	read "region?Region (optional, press Enter to skip): "

	# Validate role ARN format
	if [[ ! "$role_arn" =~ ^arn:aws:iam::[0-9]{12}:role/.+ ]]; then
		echo "Error: invalid role ARN format. Expected: arn:aws:iam::<account-id>:role/<role-name>"
		return 1
	fi

	# Create config file if it doesn't exist
	[[ ! -f "$config_file" ]] && mkdir -p "$(dirname "$config_file")" && touch "$config_file"

	# Check for duplicate profile
	if grep -qF "[profile ${profile_name}]" "$config_file"; then
		echo "Error: profile '${profile_name}' already exists in ${config_file}"
		return 1
	fi

	# Verify source profile exists
	if ! grep -qF "[profile ${source_profile}]" "$config_file"; then
		echo "Error: source profile '${source_profile}' does not exist in ${config_file}"
		return 1
	fi

	# Append profile block
	if [[ -n "$region" ]]; then
		printf '\n[profile %s]\nrole_arn = %s\nsource_profile = %s\nregion = %s\n' \
			"$profile_name" "$role_arn" "$source_profile" "$region" >> "$config_file"
	else
		printf '\n[profile %s]\nrole_arn = %s\nsource_profile = %s\n' \
			"$profile_name" "$role_arn" "$source_profile" >> "$config_file"
	fi

	echo "Added profile '${profile_name}' to ${config_file}"
}

# terragrunt (Linux installs OpenTofu only; macOS also has terraform)
alias tgf='terragrunt hcl format && tofu fmt --recursive'
alias tg='TG_TF_PATH=$(which tofu) terragrunt'
alias tgo='tg'
alias tgt='TG_TF_PATH=$(which terraform) terragrunt'
cleartf() {
  local dirpath="${1:-.}"
  find "$dirpath" \
    \( -type d -name '.terraform' -o -type d -name '.terragrunt-cache' -o -type f -name '.terraform.lock.hcl' \) \
    -print -exec rm -rf {} +
}
# python
function svenv {
  if [[ ! -f .venv/bin/activate ]]; then
    read -q "?No virtualenv at $PWD/.venv. Create it? [Y/n] "
    print
    [[ $REPLY == [nN] ]] && return
    python3 -m venv .venv || return
  fi
  source .venv/bin/activate
}

# docker
alias dc='docker-compose'

# dev
alias v=nvim
alias cd=z
alias cdi=zi
alias grep='rg'
alias sed=sd
alias find='fd'
alias cat='bat --style=auto'
alias ls='eza --icons --group-directories-first'
alias lg=lazygit

# cliamp: resolve the Spotify client_id from 1Password on launch (personal
# account), cached in the Keychain for 24h.
cliamp() {
  [[ -n "$SPOTIFY_CLIENT_ID" ]] || _op_env SPOTIFY_CLIENT_ID 'op://Private/spotify keys/client_id' 86400 my.1password.ca
  command cliamp "$@"
}

# suffix aliases
if [[ "$SHELL" == *"zsh"* ]]; then
  alias -s {md,txt,json,yaml,yml,toml,conf,ini}=nvim
  alias -s log="tail -f"
fi
