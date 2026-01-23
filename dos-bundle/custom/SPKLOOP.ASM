; SPKLOOP.COM - Interactive Text-to-Speech Loop for Dr. Sbaitso
; Uses already-loaded SBTALKER driver via INT 2F AX=FBFB
; Assemble: nasm -f bin -o SPKLOOP.COM SPKLOOP.ASM
; Usage: SBTALKER /dBLASTER then SPKLOOP

org 100h

section .text

start:
    ; Print banner
    mov dx, msg_banner
    mov ah, 09h
    int 21h

    ; Find SBTALKER driver
    call find_driver
    jc .no_driver

    ; Print ready message
    mov dx, msg_ready
    mov ah, 09h
    int 21h

.main_loop:
    ; Display prompt
    mov dx, msg_prompt
    mov ah, 09h
    int 21h

    ; Read keyboard input using DOS INT 21h AH=0Ah (buffered input)
    mov dx, input_buffer
    mov ah, 0Ah
    int 21h

    ; Print newline after input
    mov dx, msg_newline
    mov ah, 09h
    int 21h

    ; Get actual length of input (stored in byte 1 of buffer)
    xor ax, ax
    mov al, byte [input_buffer+1]
    or al, al
    jz .main_loop          ; Empty input, loop again

    ; Check for EXIT command
    cmp al, 4              ; Length of "EXIT"
    jne .not_exit
    mov si, input_buffer+2
    mov di, cmd_exit
    mov cx, 4
    call compare_strings
    jz .do_exit

.not_exit:
    ; Copy input text to SBTALKER buffer and speak
    call speak_text

    jmp .main_loop

.do_exit:
    mov dx, msg_goodbye
    mov ah, 09h
    int 21h
    mov ax, 4C00h
    int 21h

.no_driver:
    mov dx, msg_error
    mov ah, 09h
    int 21h
    mov ax, 4C01h
    int 21h

; ================================================================
; find_driver - Detect SBTALKER via INT 2F AX=FBFB
; Returns: CF=0 success, CF=1 error
; ================================================================
find_driver:
    push es
    push bx

    mov ax, 0FBFBh         ; Detection command
    int 2Fh

    mov ax, es             ; Check if response is valid
    or ax, ax
    jz .not_found

    ; Save driver segment and function pointer
    mov [driver_seg], es
    mov [struct_ptr], bx
    mov ax, es:[bx+4]      ; Function offset
    mov [func_off], ax
    mov ax, es:[bx+6]      ; Function segment
    mov [func_seg], ax

    ; Print success message
    mov dx, msg_found
    mov ah, 09h
    int 21h

    clc
    jmp .done

.not_found:
    stc

.done:
    pop bx
    pop es
    ret

; ================================================================
; speak_text - Copy input to SBTALKER buffer and speak
; ================================================================
speak_text:
    push es
    push di
    push si
    push cx
    push ax

    ; Setup ES to driver segment
    mov es, [driver_seg]

    ; Get length from input buffer
    xor cx, cx
    mov cl, byte [input_buffer+1]

    ; Copy text from input_buffer+2 to driver_seg:01EF
    mov si, input_buffer+2
    mov di, 01EFh

    cld
.copy_loop:
    lodsb
    stosb
    loop .copy_loop

    ; Null-terminate
    xor al, al
    stosb

    ; Set length byte at driver_seg:01EE
    mov di, 01EEh
    mov al, byte [input_buffer+1]
    mov es:[di], al

    ; Call SBTALKER with AL=07 (SPEAK command)
    mov al, 07h
    call far [func_ptr]

    pop ax
    pop cx
    pop si
    pop di
    pop es
    ret

; ================================================================
; compare_strings - Compare SI and DI for CX bytes (case insensitive)
; Returns: ZF=1 if equal
; ================================================================
compare_strings:
    push ax
    push bx
    push cx
    push si
    push di

.cmp_loop:
    lodsb                  ; Get char from SI
    ; Convert to uppercase
    cmp al, 'a'
    jb .no_upper1
    cmp al, 'z'
    ja .no_upper1
    sub al, 32
.no_upper1:
    mov bl, al

    mov al, [di]
    inc di
    ; Convert to uppercase
    cmp al, 'a'
    jb .no_upper2
    cmp al, 'z'
    ja .no_upper2
    sub al, 32
.no_upper2:

    cmp al, bl
    jne .not_equal
    loop .cmp_loop

    ; Equal
    xor ax, ax             ; Set ZF=1
    jmp .cmp_done

.not_equal:
    or ax, 1               ; Clear ZF

.cmp_done:
    pop di
    pop si
    pop cx
    pop bx
    pop ax
    ret

; ================================================================
; Data Section
; ================================================================
section .data

msg_banner:     db '=================================', 13, 10
                db '  Dr. Sbaitso Speech Interface', 13, 10
                db '=================================', 13, 10
                db 'Type text and press Enter to speak', 13, 10
                db 'Type EXIT to quit', 13, 10, 13, 10, '$'
msg_found:      db 'SBTALKER driver found!', 13, 10, '$'
msg_ready:      db 'Ready. Type something to speak:', 13, 10, 13, 10, '$'
msg_prompt:     db '> $'
msg_newline:    db 13, 10, '$'
msg_error:      db 'ERROR: SBTALKER not loaded!', 13, 10
                db 'Run: SBTALKER /dBLASTER first', 13, 10, '$'
msg_goodbye:    db 'Goodbye!', 13, 10, '$'
cmd_exit:       db 'EXIT'

; DOS buffered input: byte 0 = max length, byte 1 = actual length, bytes 2+ = text
input_buffer:   db 254          ; Max length
                db 0            ; Actual length (filled by DOS)
input_text:     times 254 db 0  ; Text buffer

; ================================================================
; BSS Section (uninitialized data)
; ================================================================
section .bss

driver_seg:     resw 1          ; Saved driver segment
struct_ptr:     resw 1          ; Saved structure pointer
func_ptr:
func_off:       resw 1          ; Function offset
func_seg:       resw 1          ; Function segment
