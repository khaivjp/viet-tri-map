/* Mach Lab | Tuan 01 - 02. Tu viet ban dau truoc khi xem dap an.
   Bien dich: gcc -std=c11 -Wall -Wextra xe.c -o xe
   Moi lan chay nhap hai toc do nguyen theo thu tu trai phai. */
#include <stdio.h>
#include <stdlib.h>
#include <ctype.h>

/* Ham nay gia su dau vao da nam trong khoang 0..30 cm/s. */
const char *huong_xe(int trai, int phai) {
    if (trai == 0 && phai == 0) return "DUNG";
    if (trai == phai) return "THANG";
    if (trai < phai) return "TRAI";
    return "PHAI";
}

/* Tuan 02. Khong dung lai lenh cu neu thieu du lieu. */
static int doc_toc_do(char **vi_tri, int *gia_tri) {
    char *cuoi;
    long v = strtol(*vi_tri, &cuoi, 10);
    if (*vi_tri == cuoi || v < 0 || v > 30) return 0;
    if (*cuoi && !isspace((unsigned char)*cuoi)) return 0;
    *gia_tri = (int)v;
    *vi_tri = cuoi;
    return 1;
}

int main(void) {
    char dong[96], *p = dong;
    int trai, phai;
    if (!fgets(dong, sizeof dong, stdin) ||
        !doc_toc_do(&p, &trai) || !doc_toc_do(&p, &phai)) {
        puts("DUNG - LOI DAU VAO");
        return 1;
    }
    while (isspace((unsigned char)*p)) ++p;
    if (*p || (p == dong + sizeof dong - 1 && p[-1] != '\n')) {
        puts("DUNG - LOI DAU VAO");
        return 1;
    }
    puts(huong_xe(trai, phai));
    return 0;
}
